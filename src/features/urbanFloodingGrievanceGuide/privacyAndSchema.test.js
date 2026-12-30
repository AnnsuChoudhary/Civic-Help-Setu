// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  DISALLOWED_UPLOAD_KEYS,
  detectSensitiveSignals,
  escapeCsvCell,
  redactDraftObject,
  redactGuideText,
  safeOfficialLink,
} from './privacy.js';
import {
  isOfficialHttpsUrl,
  isValidClockTime,
  isValidIsoDate,
  validateCorrectionReport,
  validateEvidenceEntryInput,
  validateSourceRecord,
} from './schema.js';
import {
  STORAGE_KEY,
  loadDraftState,
  saveDraftState,
  withdrawConsentAndClearStorage,
} from './storage.js';

describe('schema validation', () => {
  it('validates every catalog source record strictly against official HTTPS .gov.in/.nic.in policy', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(15);
    OFFICIAL_SOURCES.forEach((src) => {
      const check = validateSourceRecord(src);
      expect(check.valid, `${src.id}: ${check.errors.join('; ')}`).toBe(true);
    });
  });

  it('rejects non-official, insecure, credentialed, or javascript URLs', () => {
    expect(isOfficialHttpsUrl('https://ndma.gov.in/')).toBe(true);
    expect(isOfficialHttpsUrl('https://mcdonline.nic.in/portal')).toBe(true);
    expect(isOfficialHttpsUrl('http://ndma.gov.in/')).toBe(false);
    expect(isOfficialHttpsUrl('https://user:pass@ndma.gov.in/')).toBe(false);
    expect(isOfficialHttpsUrl('https://fakegov.in.evil.example/')).toBe(false);
    expect(isOfficialHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(safeOfficialLink('https://ndma.gov.in/path?token=secret#frag')).toBe(
      'https://ndma.gov.in/path',
    );
    expect(safeOfficialLink('https://example.com/a')).toBe('');
  });

  it('validates ISO calendar dates and 24-hour clock times strictly', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('29-12-2026')).toBe(false);
    expect(isValidClockTime('00:00')).toBe(true);
    expect(isValidClockTime('23:59')).toBe(true);
    expect(isValidClockTime('24:00')).toBe(false);
    expect(isValidClockTime('99:99')).toBe(false);
  });

  it('validates evidence entry and correction report inputs', () => {
    const badEntry = validateEvidenceEntryInput({
      incidentDate: '2026-02-30',
      incidentTime: '25:00',
      issueType: 'unknown_type',
      corridorType: 'municipal_ward',
      waterDepth: 'ankle',
      electricalHazard: 'no',
      localityTag: 'a',
      summary: 'short',
      status: 'draft',
    });
    expect(badEntry.valid).toBe(false);
    expect(badEntry.fieldErrors.incidentDate).toBeTruthy();
    expect(badEntry.fieldErrors.incidentTime).toBeTruthy();
    expect(badEntry.fieldErrors.issueType).toBeTruthy();
    expect(badEntry.fieldErrors.localityTag).toBeTruthy();
    expect(badEntry.fieldErrors.summary).toBeTruthy();

    const goodEntry = validateEvidenceEntryInput({
      incidentDate: '2026-07-18',
      incidentTime: '14:30',
      issueType: 'blocked_drain',
      corridorType: 'municipal_ward',
      waterDepth: 'calf',
      electricalHazard: 'no',
      localityTag: 'Station Road Junction',
      summary: 'Stormwater grate filled with silt and plastic debris after rain.',
      status: 'submitted_externally',
    });
    expect(goodEntry.valid).toBe(true);

    const badCorr = validateCorrectionReport({
      issueType: 'outdated_url',
      geography: 'X',
      officialUrl: 'http://ndma.gov.in',
      summary: 'Too short',
    });
    expect(badCorr.valid).toBe(false);
  });
});

describe('privacy, redaction, and CSV safety', () => {
  it('detects and redacts personal identifiers, secrets, coordinates, vehicle plates, and docket IDs', () => {
    const sample =
      'Call +91 9876543210 or mail citizen@example.org. Aadhaar 1234 5678 9012, PAN ABCDE1234F, ' +
      'coords 19.0760, 72.8777, flat no 402, MH 12 AB 1234, GRV-2026-998877, consumer no: 55443322, ' +
      'UPI: user@okaxis, OTP: 123456, complainant: Rajesh Kumar, bearer eyJhbGciOiJIUzI1NiJ9.abc.def';
    const signals = detectSensitiveSignals(sample);
    expect(signals.length).toBeGreaterThanOrEqual(8);

    const redacted = redactGuideText(sample);
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('citizen@example.org');
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('19.0760');
    expect(redacted).not.toContain('MH 12 AB 1234');
    expect(redacted).not.toContain('GRV-2026-998877');
    expect(redacted).not.toContain('user@okaxis');
    expect(redacted).not.toContain('123456');
    expect(redacted).not.toContain('Rajesh Kumar');
    expect(redacted).not.toContain('eyJhbGciOiJIUzI1NiJ9');
  });

  it('strips all disallowed upload keys recursively from drafts', () => {
    const payload = { summary: 'Safe drain note' };
    DISALLOWED_UPLOAD_KEYS.forEach((key) => {
      payload[key] = 'binary-or-data-url';
    });
    const cleaned = redactDraftObject(payload);
    expect(cleaned.summary).toBe('Safe drain note');
    DISALLOWED_UPLOAD_KEYS.forEach((key) => {
      expect(key in cleaned).toBe(false);
    });
  });

  it('neutralizes CSV formula injection (CWE-1236) and redacts PII', () => {
    expect(escapeCsvCell('=HYPERLINK("https://evil.example")')).toBe(
      '"\'=HYPERLINK(""https://evil.example"")"',
    );
    expect(escapeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(escapeCsvCell('-cmd')).toBe('"\'-cmd"');
    expect(escapeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(escapeCsvCell('mail test@example.org')).toBe('"mail [REDACTED_EMAIL]"');
  });
});

describe('consent-gated storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    withdrawConsentAndClearStorage();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('never writes before explicit opt-in consent, redacts on save, and clears on withdraw', () => {
    const refused = saveDraftState({ consentGiven: false, stateId: 'MH' });
    expect(refused.ok).toBe(false);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    const saved = saveDraftState({
      consentGiven: true,
      stateId: 'MH',
      evidenceLog: [
        {
          id: 'e1',
          incidentDate: '2026-07-10',
          issueType: 'blocked_drain',
          corridorType: 'municipal_ward',
          waterDepth: 'ankle',
          electricalHazard: 'no',
          localityTag: 'Ward 5 Bus Stop',
          summary: 'Contact 9876543210 regarding blocked drain near stop.',
          status: 'draft',
          photo: 'should-be-stripped',
        },
      ],
    });
    expect(saved.ok).toBe(true);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(raw).not.toContain('9876543210');
    expect(raw).not.toContain('should-be-stripped');

    const loaded = loadDraftState();
    expect(loaded.persisted).toBe(true);
    expect(loaded.draft.stateId).toBe('MH');
    expect(loaded.draft.evidenceLog).toHaveLength(1);

    withdrawConsentAndClearStorage();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(loadDraftState().persisted).toBe(false);
  });

  it('falls back safely to in-memory storage when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const saved = saveDraftState({ consentGiven: true, stateId: 'KA' });
    expect(saved.ok).toBe(true);
    expect(saved.storageMode).toBe('memory');
    expect(loadDraftState().draft.stateId).toBe('KA');
  });
});

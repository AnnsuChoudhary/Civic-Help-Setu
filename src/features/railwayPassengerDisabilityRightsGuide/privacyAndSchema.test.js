import { afterEach, describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  detectSensitiveSignals,
  escapeCsvCell,
  hasSensitiveContent,
  redactDraftObject,
  redactGuideText,
  safeOfficialLink,
} from './privacy.js';
import {
  isOfficialHttpsUrl,
  isValidIsoDate,
  validateFollowUpEntry,
  validateSourceRecord,
} from './schema.js';
import {
  STORAGE_KEY,
  loadDraftState,
  saveDraftState,
  withdrawConsentAndClearStorage,
} from './storage.js';

describe('schema validation', () => {
  it('validates all catalog OFFICIAL_SOURCES entries', () => {
    for (const source of OFFICIAL_SOURCES) {
      const check = validateSourceRecord(source);
      expect(check.valid, `${source.id}: ${check.errors.join(', ')}`).toBe(true);
    }
  });

  it('rejects invalid calendar dates and non-HTTPS or localhost URLs', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('29-12-2026')).toBe(false);

    expect(isOfficialHttpsUrl('https://indianrailways.gov.in/')).toBe(true);
    expect(isOfficialHttpsUrl('http://indianrailways.gov.in/')).toBe(false);
    expect(isOfficialHttpsUrl('https://localhost/test')).toBe(false);
    expect(isOfficialHttpsUrl('javascript:alert(1)')).toBe(false);
  });

  it('validates follow-up entries', () => {
    expect(validateFollowUpEntry({ title: 'ab', stage: 'bad', date: 'bad' }).valid).toBe(false);
    expect(
      validateFollowUpEntry({
        title: 'Checked 139 wheelchair info',
        stage: 'planned',
        date: '2026-12-29',
      }).valid,
    ).toBe(true);
  });
});

describe('privacy detection & redaction', () => {
  it('detects and redacts railway/disability sensitive data', () => {
    const sample =
      'Passenger: Asha Rao PNR 2415678901 UDID: MH12345678901 Diagnosis: cerebral palsy UPI asha@okicici IFSC SBIN0001234 OTP 482910';
    expect(hasSensitiveContent(sample)).toBe(true);
    const signals = detectSensitiveSignals(sample);
    expect(signals).toContain('pnr');
    expect(signals).toContain('disability_id');
    expect(signals).toContain('medical');
    expect(signals).toContain('financial');
    expect(signals).toContain('secret');

    const redacted = redactGuideText(sample);
    expect(redacted).not.toContain('2415678901');
    expect(redacted).not.toContain('MH12345678901');
    expect(redacted).not.toContain('cerebral palsy');
    expect(redacted).not.toContain('asha@okicici');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('482910');
    expect(redacted).not.toContain('Asha Rao');
  });

  it('strips disallowed upload and PII keys from draft objects', () => {
    const cleaned = redactDraftObject({
      stationNote: 'Pune Jn',
      udidNumber: 'MH0001',
      pnr: '1234567890',
      medicalReport: 'base64...',
      attachment: { dataUrl: 'data:image/png;base64,abc' },
      irctcPassword: 'secret',
    });
    expect(cleaned).toEqual({ stationNote: 'Pune Jn' });
  });

  it('keeps HTTPS links without query strings and neutralizes CSV cells', () => {
    expect(safeOfficialLink('https://www.irctc.co.in/nget/?token=secret#frag')).toBe(
      'https://www.irctc.co.in/nget/',
    );
    expect(safeOfficialLink('http://example.com')).toBe('');
    expect(escapeCsvCell('=1+1')).toBe('"\'=1+1"');
  });
});

describe('storage consent & fallback', () => {
  afterEach(() => {
    withdrawConsentAndClearStorage();
  });

  it('refuses persistence without explicit consent and clears storage on withdrawal', () => {
    const refused = saveDraftState({ consentGiven: false, stationNote: 'Mumbai' });
    expect(refused.ok).toBe(false);
    expect(refused.saved).toBe(false);

    const saved = saveDraftState({
      consentGiven: true,
      stationNote: 'Mumbai PNR 2415678901',
    });
    expect(saved.ok).toBe(true);
    expect(saved.draft.stationNote).not.toContain('2415678901');

    const loaded = loadDraftState();
    expect(loaded.persisted).toBe(true);
    expect(loaded.draft.stationNote).toContain('Mumbai');

    withdrawConsentAndClearStorage();
    const after = loadDraftState();
    expect(after.persisted).toBe(false);
    expect(after.draft.stationNote).toBe('');
    expect(STORAGE_KEY).toContain('chs_railway_disability');
  });
});

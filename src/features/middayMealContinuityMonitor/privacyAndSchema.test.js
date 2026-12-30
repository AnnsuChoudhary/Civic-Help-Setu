// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildSanitizedCsvExport,
  buildSanitizedJsonExport,
  redactSensitiveText,
  sanitizeCsvCell,
  sanitizeMonitorEntry,
  sanitizeRuntimeError,
} from './privacy.js';
import {
  evaluateFreshness,
  isSafeOfficialUrl,
  parseIsoDate,
  validateMonitorEntry,
} from './schema.js';
import {
  STORAGE_KEY,
  clearMonitorState,
  loadMonitorState,
  resetMemoryStoreForTests,
  saveMonitorState,
} from './storage.js';

describe('privacy, schema, and storage safety', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetMemoryStoreForTests();
  });

  it('redacts Aadhaar, phone, email, PAN, IFSC, ration ID, bank account, names, roll no, DOB, and rounds GPS', () => {
    const raw =
      'Aadhaar 2345 6789 0123, mobile +91 9876543210, test@example.org, PAN ABCDE1234F, IFSC SBIN0001234, ration no AB1234567, account no 123456789012, student name: Rohan Verma, roll no 102A, DOB 12/04/2015, GPS 18.52043, 73.85674';
    const res = redactSensitiveText(raw);

    expect(res.hadSensitiveData).toBe(true);
    expect(res.text).toContain('[REDACTED-AADHAAR]');
    expect(res.text).toContain('[REDACTED-PHONE]');
    expect(res.text).toContain('[REDACTED-EMAIL]');
    expect(res.text).toContain('[REDACTED-PAN]');
    expect(res.text).toContain('[REDACTED-IFSC]');
    expect(res.text).toContain('[REDACTED-RATION-ID]');
    expect(res.text).toContain('[REDACTED-ACCOUNT]');
    expect(res.text).toContain('[REDACTED-NAME]');
    expect(res.text).toContain('[REDACTED-STUDENT-ID]');
    expect(res.text).toContain('[REDACTED-DOB]');
    expect(res.text).toContain('18.52, 73.86 (~1km approx)');
    expect(res.text).not.toContain('Rohan Verma');
    expect(res.text).not.toContain('18.52043');
  });

  it('neutralizes spreadsheet formula prefixes in CSV exports', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe('"\'+SUM(A1:A2)"');

    const csv = buildSanitizedCsvExport([
      {
        id: 'e1',
        title: '=malicious()',
        schoolLabel: 'SCH-101',
        notes: 'phone 9876543210',
      },
    ]);
    expect(csv).toContain('"\'=malicious()"');
    expect(csv).not.toContain('9876543210');
  });

  it('builds sanitized JSON exports with privacy metadata', () => {
    const jsonText = buildSanitizedJsonExport({
      schemaVersion: '1.0.0',
      entries: [
        {
          id: 'e2',
          title: 'Grain break',
          schoolLabel: 'SCH-102',
          notes: 'Cook name: Meena Devi',
        },
      ],
      correctionDrafts: [
        {
          id: 'c1',
          sourceId: 'src_pmposhan_portal',
          issueType: 'broken_url',
          summary: 'Call 9123456789 for info',
        },
      ],
    });
    const parsed = JSON.parse(jsonText);
    expect(parsed.privacyMinimization.childPiiAllowed).toBe(false);
    expect(parsed.entries[0].notes).not.toContain('Meena Devi');
    expect(parsed.correctionDrafts[0].summary).not.toContain('9123456789');
    expect(parsed.correctionDrafts[0].submittedExternally).toBe(false);
  });

  it('validates official URLs, ISO dates, and freshness boundaries strictly', () => {
    expect(isSafeOfficialUrl('https://pmposhan.education.gov.in/')).toBe(true);
    expect(isSafeOfficialUrl('http://pmposhan.education.gov.in/')).toBe(false);
    expect(isSafeOfficialUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeOfficialUrl('https://user:pass@example.gov.in/')).toBe(false);

    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-12-30')).not.toBeNull();

    expect(evaluateFreshness(null, '2026-12-30').level).toBe('unavailable');
    expect(evaluateFreshness('2027-01-05', '2026-12-30').level).toBe('unavailable');
    expect(evaluateFreshness('2026-01-01', '2026-12-30').isStale).toBe(true);
    expect(evaluateFreshness('2026-12-01', '2026-12-30').level).toBe('fresh');
  });

  it('enforces monitor entry validation rules including safety checkbox and missed days bounds', () => {
    const invalid = validateMonitorEntry({
      title: 'Hi',
      schoolLabel: '',
      domain: 'bad',
      categoryId: '',
      kitchenModel: 'bad',
      severity: 'bad',
      status: 'bad',
      dataQuality: 'bad',
      localBodyType: 'bad',
      interruptionDuration: 'bad',
      missedMealDays: 500,
      observationDate: '30-12-2026',
      photoSafetyConfirmed: false,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.title).toBeTruthy();
    expect(invalid.errors.schoolLabel).toBeTruthy();
    expect(invalid.errors.missedMealDays).toBeTruthy();
    expect(invalid.errors.observationDate).toBeTruthy();
    expect(invalid.errors.photoSafetyConfirmed).toBeTruthy();
  });

  it('gates localStorage writes behind explicit user consent and clears completely', () => {
    const entry = sanitizeMonitorEntry({
      id: 'log_1',
      title: 'Fuel shortage pause',
      schoolLabel: 'SCH-09',
      photoSafetyConfirmed: true,
    }).entry;

    const memSave = saveMonitorState({
      storageConsent: false,
      entries: [entry],
    });
    expect(memSave.mode).toBe('memory');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    const persisted = saveMonitorState({
      storageConsent: true,
      entries: [entry],
    });
    expect(persisted.mode).toBe('localStorage');
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    const loaded = loadMonitorState();
    expect(loaded.state.entries.length).toBe(1);

    const cleared = clearMonitorState();
    expect(cleared.state.entries).toEqual([]);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('sanitizes runtime errors before display', () => {
    const msg = sanitizeRuntimeError(new Error('Failed for phone 9876543210'));
    expect(msg).not.toContain('9876543210');
    expect(msg).toContain('[REDACTED-PHONE]');
  });
});

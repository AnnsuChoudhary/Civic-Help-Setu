import { beforeEach, describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  detectAndRedactGroundwaterText,
  escapeCsvCell,
  redactGroundwaterText,
  safeHttpsUrl,
  safeShareableHttpsUrl,
  sanitizeComplianceLogEntry,
} from './privacy.js';
import {
  isValidIsoDate,
  validateComplianceLogEntry,
  validateGapReportInput,
  validatePathwayInput,
  validateRenewalInput,
  validateSourceRecord,
} from './schema.js';
import {
  STORAGE_KEY,
  clearComplianceLog,
  loadComplianceLog,
  resetMemoryFallbackForTests,
  saveComplianceLog,
} from './storage.js';

function createMemoryStorage({ throwOnGet = false, throwOnSet = false, throwOnRemove = false } = {}) {
  const data = new Map();
  return {
    getItem(key) {
      if (throwOnGet) throw new Error('blocked');
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      if (throwOnSet) throw new Error('quota exceeded');
      data.set(key, String(value));
    },
    removeItem(key) {
      if (throwOnRemove) throw new Error('blocked');
      data.delete(key);
    },
  };
}

describe('catalog source schema integrity', () => {
  it('ensures every source record in catalog.js passes strict schema validation', () => {
    for (const src of OFFICIAL_SOURCES) {
      const check = validateSourceRecord(src);
      expect(check.valid, `${src.id}: ${check.errors.join('; ')}`).toBe(true);
    }
  });
});

describe('schema validation', () => {
  it('validates real Gregorian ISO dates and rejects invalid calendar dates', () => {
    expect(isValidIsoDate('2026-12-29')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('29-12-2026')).toBe(false);
  });

  it('rejects missing state/use and invalid KLD values in pathway input', () => {
    const missing = validatePathwayInput({ stateCode: '', useCategory: '' });
    expect(missing.valid).toBe(false);
    expect(missing.fieldErrors.stateCode).toBeTruthy();
    expect(missing.fieldErrors.useCategory).toBeTruthy();

    const badKld = validatePathwayInput({
      stateCode: 'MH',
      useCategory: 'industrial',
      extractionKld: -5,
    });
    expect(badKld.valid).toBe(false);
    expect(badKld.fieldErrors.extractionKld).toBeTruthy();
  });

  it('validates renewal calculator inputs strictly', () => {
    expect(validateRenewalInput({ expiryDate: '2027-06-30', advanceDays: 90 }).valid).toBe(true);
    expect(validateRenewalInput({ expiryDate: '', advanceDays: 90 }).valid).toBe(false);
    expect(validateRenewalInput({ expiryDate: '2027-02-30', advanceDays: 90 }).valid).toBe(false);
    expect(validateRenewalInput({ expiryDate: '2027-06-30', advanceDays: 0 }).valid).toBe(false);
    expect(validateRenewalInput({ expiryDate: '2027-06-30', advanceDays: 400 }).valid).toBe(false);
  });

  it('validates local log entries and gap reports strictly', () => {
    expect(
      validateComplianceLogEntry({
        label: 'Ok',
        category: 'noc_renewal',
        status: 'planned',
      }).valid
    ).toBe(false);

    expect(
      validateComplianceLogEntry({
        label: 'Unit A calibration check',
        category: 'meter_calibration',
        status: 'planned',
        dueDate: '2027-03-15',
      }).valid
    ).toBe(true);

    const badGap = validateGapReportInput({
      issueType: 'broken_link',
      jurisdiction: 'MH',
      suggestedUrl: 'http://insecure.example.com/',
      description: 'too short',
    });
    expect(badGap.valid).toBe(false);
    expect(badGap.fieldErrors.suggestedUrl).toContain('https://');
    expect(badGap.fieldErrors.description).toBeTruthy();
  });
});

describe('privacy & URL safety', () => {
  it('redacts personal, land-parcel, permit, financial, and secret patterns', () => {
    const sample =
      'Name <script>alert(1)</script> Aadhaar 2345 6789 0123 PAN ABCDE1234F phone +91 9876543210 email test@example.com coords 19.0760, 72.8777 Khasra 123/4 Plot No 99 CGWA/NOC/IND/2025/99999 OTP: 482910 UPI foo@oksbi MH12AB1234 SBIN0001234';
    const result = detectAndRedactGroundwaterText(sample);
    expect(result.wasRedacted).toBe(true);
    expect(result.text).not.toContain('<script>');
    expect(result.text).not.toContain('2345 6789 0123');
    expect(result.text).not.toContain('ABCDE1234F');
    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('test@example.com');
    expect(result.text).not.toContain('19.0760');
    expect(result.text).not.toContain('123/4');
    expect(result.text).not.toContain('482910');
    expect(result.text).not.toContain('foo@oksbi');
    expect(result.text).not.toContain('MH12AB1234');
    expect(result.text).not.toContain('SBIN0001234');
    expect(redactGroundwaterText('Pune district industrial check')).toBe(
      'Pune district industrial check'
    );
  });

  it('enforces HTTPS-only URLs and strips query/fragment when sharing', () => {
    expect(safeHttpsUrl('https://cgwa-bhuneer.mowr.gov.in/')).toBe('https://cgwa-bhuneer.mowr.gov.in/');
    expect(safeHttpsUrl('http://upgwdonline.in/')).toBe('');
    expect(safeHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpsUrl('https://user:pass@example.gov.in/')).toBe('');
    expect(safeShareableHttpsUrl('https://cgwa.mowr.gov.in/page?id=123#sec')).toBe(
      'https://cgwa.mowr.gov.in/page'
    );
  });

  it('escapes formula injection characters in CSV cells', () => {
    expect(escapeCsvCell('=1+1')).toBe(`"'=1+1"`);
    expect(escapeCsvCell('@SUM(A1)')).toBe(`"'@SUM(A1)"`);
    expect(escapeCsvCell('normal "quoted"')).toBe(`"normal ""quoted"""`);
  });

  it('sanitizes compliance log entries prior to saving', () => {
    const { entry, wasRedacted } = sanitizeComplianceLogEntry({
      id: 'gw-1',
      label: 'Check 9876543210',
      category: 'noc_renewal',
      status: 'planned',
      notes: 'Plot No 14B CGWA/NOC/2025/12345',
      createdAt: '2026-12-29',
    });
    expect(wasRedacted).toBe(true);
    expect(entry.label).not.toContain('9876543210');
    expect(entry.notes).not.toContain('14B');
  });
});

describe('storage resilience and clear-all', () => {
  beforeEach(() => {
    resetMemoryFallbackForTests();
  });

  it('saves, loads, scrubs, and clears entries in localStorage', () => {
    const storage = createMemoryStorage();
    const saveRes = saveComplianceLog(
      [
        {
          id: 'gw-test',
          label: 'Unit A 9876543210',
          stateCode: 'MH',
          useCategory: 'industrial',
          category: 'meter_calibration',
          status: 'planned',
          dueDate: '2027-05-01',
          notes: 'Annual meter check',
          createdAt: '2026-12-29',
        },
      ],
      storage
    );
    expect(saveRes.ok).toBe(true);
    expect(saveRes.storageMode).toBe('localStorage');

    const loaded = loadComplianceLog(storage);
    expect(loaded.entries).toHaveLength(1);
    expect(loaded.entries[0].label).not.toContain('9876543210');

    const cleared = clearComplianceLog(storage);
    expect(cleared.ok).toBe(true);
    expect(loadComplianceLog(storage).entries).toHaveLength(0);
  });

  it('recovers cleanly from corrupted JSON, quota errors, and null storage', () => {
    const corrupt = createMemoryStorage();
    corrupt.setItem(STORAGE_KEY, '{not-json');
    const loadedCorrupt = loadComplianceLog(corrupt);
    expect(loadedCorrupt.entries).toEqual([]);
    expect(loadedCorrupt.error).toContain('could not be read');

    const quotaStorage = createMemoryStorage({ throwOnSet: true });
    const quotaSave = saveComplianceLog(
      [
        {
          id: 'gw-mem',
          label: 'Memory fallback task',
          category: 'water_audit',
          status: 'planned',
          createdAt: '2026-12-29',
        },
      ],
      quotaStorage
    );
    expect(quotaSave.ok).toBe(false);
    expect(quotaSave.storageMode).toBe('memory');
    expect(quotaSave.error).toContain('blocked or full');

    const nullSave = saveComplianceLog([], null);
    expect(nullSave.ok).toBe(true);
    expect(nullSave.storageMode).toBe('memory');

    const removeFail = createMemoryStorage({ throwOnRemove: true });
    expect(clearComplianceLog(removeFail).ok).toBe(false);
  });
});

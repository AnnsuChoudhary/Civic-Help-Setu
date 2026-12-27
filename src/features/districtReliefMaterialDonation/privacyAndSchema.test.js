import { describe, it, expect, beforeEach } from 'vitest';
import {
  COLLECTION_POINTS,
  INVENTORY_NEEDS,
  JURISDICTION_VARIATIONS,
  OFFICIAL_SOURCES,
} from './catalog.js';
import {
  detectSensitiveRedactions,
  maskReceiptReference,
  redactCitizenText,
  safeOfficialUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateCollectionPoint,
  validateInventoryNeed,
  validateOfficialSource,
  validatePrepDraft,
} from './schema.js';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from './storage.js';

describe('privacy redaction & URL safety', () => {
  it('redacts personal data, UPI handles, IFSC, OTP, bank accounts, and receipt references', () => {
    const sample =
      'Aadhaar 1234 5678 9012, PAN ABCDE1234F, phone 9876543210, email test@example.org, ' +
      'UPI helper@okaxis, IFSC SBIN0001234, OTP: 482910, ref RCPT-2026-0042';
    const redacted = redactCitizenText(sample);

    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('test@example.org');
    expect(redacted).not.toContain('helper@okaxis');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('482910');
    expect(redacted).not.toContain('RCPT-2026-0042');
    expect(detectSensitiveRedactions(sample).changed).toBe(true);
    expect(detectSensitiveRedactions('Two sealed cartons of biscuits').changed).toBe(false);
  });

  it('masks receipt references safely', () => {
    expect(maskReceiptReference('')).toBe('');
    expect(maskReceiptReference('123')).toBe('••••');
    expect(maskReceiptReference('RCPT-2026-0042')).toBe('••••0042');
  });

  it('blocks unsafe URLs and strips query strings / fragments from official URLs', () => {
    expect(safeOfficialUrl('javascript:alert(1)')).toBe('');
    expect(safeOfficialUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeOfficialUrl('https://ndma.gov.in/notice?token=abc#top')).toBe(
      'https://ndma.gov.in/notice',
    );
  });
});

describe('catalog schema & privacy-safe fixtures', () => {
  it('passes official source schema validation for every entry', () => {
    OFFICIAL_SOURCES.forEach((entry) => {
      const result = validateOfficialSource(entry);
      expect(result, `${entry.id}: ${result.errors.join(', ')}`).toMatchObject({ valid: true });
    });
  });

  it('passes collection point schema validation for every entry', () => {
    COLLECTION_POINTS.forEach((point) => {
      const result = validateCollectionPoint(point);
      expect(result, `${point.id}: ${result.errors.join(', ')}`).toMatchObject({ valid: true });
    });
  });

  it('passes inventory need schema validation for every entry', () => {
    INVENTORY_NEEDS.forEach((need) => {
      const result = validateInventoryNeed(need);
      expect(result, `${need.id}: ${result.errors.join(', ')}`).toMatchObject({ valid: true });
    });
  });

  it('contains zero unredacted personal phone numbers, Aadhaar, PAN, or emails in sample fixtures', () => {
    const serialized = JSON.stringify({
      JURISDICTION_VARIATIONS,
      COLLECTION_POINTS,
      INVENTORY_NEEDS,
    });
    expect(serialized).not.toMatch(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/);
    expect(serialized).not.toMatch(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/);
    expect(serialized).not.toMatch(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
    expect(serialized).not.toMatch(/(?<!\d)[6-9]\d{9}(?!\d)/);
  });

  it('validates ISO dates and citizen prep drafts', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-13-01')).toBe(false);

    expect(
      validatePrepDraft({
        district: 'Wayanad',
        materialId: 'drinking-water',
        estimatedUnits: '5',
        notes: 'Sealed packs',
      }).valid,
    ).toBe(true);

    expect(
      validatePrepDraft({
        district: 'All Districts',
        materialId: '',
        estimatedUnits: '0',
        notes: 'a'.repeat(501),
      }).errors.length,
    ).toBeGreaterThanOrEqual(3);
  });
});

describe('offline draft storage', () => {
  beforeEach(() => {
    clearLocalDraft();
  });

  it('redacts sensitive notes and masks receipt references before storing', () => {
    saveLocalDraft({
      state: 'Kerala',
      district: 'Wayanad',
      department: 'Revenue & Disaster Management',
      collectionPointId: 'cp-kl-01',
      materialId: 'drinking-water',
      estimatedUnits: '8',
      receiptRef: 'CHL-998877',
      notes: 'My phone is 9876543210',
    });

    const loaded = loadLocalDraft();
    expect(loaded.receiptRef).toBe('••••8877');
    expect(loaded.notes).not.toContain('9876543210');

    clearLocalDraft();
    expect(loadLocalDraft()).toBeNull();
  });
});

import { describe, it, expect } from 'vitest';
import {
  buildRedactedReferenceEntry,
  maskReferenceCode,
  redactHeatNoteText,
  safeOfficialHttpsUrl,
  validateReferenceCode,
} from './privacy.js';
import { isIsoDate, validateHeatCatalog } from './schema.js';
import { HEAT_CATALOG } from './catalog.js';

describe('stateHeatActionMap privacy helpers', () => {
  it('redacts phone numbers, Aadhaar, emails, OTP, UPI, health info, coordinates, and HTML', () => {
    const dirty =
      '<script>alert(1)</script> Call 9876543210, Aadhaar 1234 5678 9012, email test@example.com, OTP 456789, pay a@ybl, 26.8467, 80.9461, house no. 12B, diagnosed with asthma.';
    const { text, redactions } = redactHeatNoteText(dirty);
    expect(text).not.toContain('alert(1)');
    expect(text).not.toContain('9876543210');
    expect(text).not.toContain('1234 5678 9012');
    expect(text).not.toContain('test@example.com');
    expect(text).not.toContain('456789');
    expect(text).not.toContain('a@ybl');
    expect(text).not.toContain('26.8467');
    expect(text).not.toContain('house no. 12B');
    expect(text).not.toContain('asthma');
    expect(redactions.length).toBeGreaterThanOrEqual(4);
  });

  it('masks reference codes and validates format', () => {
    expect(maskReferenceCode('LMC-2026-8472')).toBe('*********8472');
    expect(maskReferenceCode('1234')).toBe('***4');
    expect(validateReferenceCode('LMC-2026-8472').valid).toBe(true);
    expect(validateReferenceCode('bad ref!!').valid).toBe(false);
  });

  it('rejects empty or invalid reference entries', () => {
    expect(buildRedactedReferenceEntry({ referenceCode: '', note: '' }).ok).toBe(false);
    expect(buildRedactedReferenceEntry({ referenceCode: 'bad id!', note: 'ok' }).ok).toBe(false);

    const saved = buildRedactedReferenceEntry({
      referenceCode: 'DDMA-2026-9911',
      note: 'Water tank empty, call 9876543210',
      stateCode: 'DL',
    });
    expect(saved.ok).toBe(true);
    expect(saved.entry.maskedReference).toBe('**********9911');
    expect(saved.entry.note).not.toContain('9876543210');
  });

  it('only permits HTTPS official URLs without credentials', () => {
    expect(safeOfficialHttpsUrl('https://ddma.delhi.gov.in/')).toBe('https://ddma.delhi.gov.in/');
    expect(safeOfficialHttpsUrl('http://ddma.delhi.gov.in/')).toBe('');
    expect(safeOfficialHttpsUrl('javascript:alert(1)')).toBe('');
    expect(safeOfficialHttpsUrl('https://user:pass@ddma.delhi.gov.in/')).toBe('');
  });
});

describe('stateHeatActionMap schema validation', () => {
  it('validates ISO calendar dates strictly', () => {
    expect(isIsoDate('2026-12-26')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('26-12-2026')).toBe(false);
  });

  it('accepts the bundled catalog', () => {
    expect(() => validateHeatCatalog(HEAT_CATALOG)).not.toThrow();
  });

  it('rejects official_reference entries missing an HTTPS sourceUrl', () => {
    const bad = [
      {
        ...HEAT_CATALOG[0],
        id: 'bad-official',
        history: [{ ...HEAT_CATALOG[0].history[0], sourceUrl: 'http://insecure.gov.in/' }],
      },
    ];
    expect(() => validateHeatCatalog(bad)).toThrow();
  });

  it('rejects out-of-order version history and duplicate ids', () => {
    const outOfOrder = [
      {
        ...HEAT_CATALOG[0],
        history: [
          { ...HEAT_CATALOG[0].history[0], lastVerified: '2026-12-26' },
          { ...HEAT_CATALOG[0].history[1], lastVerified: '2026-12-01' },
        ],
      },
    ];
    expect(() => validateHeatCatalog(outOfOrder)).toThrow(/oldest-first/);

    expect(() => validateHeatCatalog([HEAT_CATALOG[0], HEAT_CATALOG[0]])).toThrow(/Duplicate/);
  });
});

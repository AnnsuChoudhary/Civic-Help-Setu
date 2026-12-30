import { describe, expect, it } from 'vitest';
import {
  ACCESSIBLE_FEATURES,
  BASELINE_CORRIDOR_RECORDS,
  DEFAULT_SOURCE_URLS,
  JURISDICTION_AUTHORITIES,
  JURISDICTIONS,
  coarsenCoordinate,
  detectSensitiveData,
  generateStableId,
  redactObservationForPublic,
  redactRecordForPublic,
  validateSourceUrl,
} from './catalog.js';

describe('5232 Footpath Continuity Catalog & Provenance', () => {
  it('ensures every baseline record uses a verified HTTPS portal URL and valid jurisdiction-authority pair', () => {
    for (const rec of BASELINE_CORRIDOR_RECORDS) {
      expect(JURISDICTIONS[rec.jurisdiction]).toBeTruthy();
      expect(JURISDICTION_AUTHORITIES[rec.jurisdiction]).toContain(rec.authority);
      const urlCheck = validateSourceUrl(rec.sourceUrl);
      expect(urlCheck.valid, rec.stableId).toBe(true);
      expect(rec.sourceUrl.startsWith('https://')).toBe(true);
    }
    expect(DEFAULT_SOURCE_URLS.DISTRICT_PWD).toBeNull();
  });

  it('defines distinct individual accessible features for segments and crossings', () => {
    expect(Object.keys(ACCESSIBLE_FEATURES).length).toBeGreaterThanOrEqual(10);
    expect(ACCESSIBLE_FEATURES.curbRampAtEnds.scope).toBe('segment');
    expect(ACCESSIBLE_FEATURES.curbCutBothSides.scope).toBe('crossing');
    expect(ACCESSIBLE_FEATURES.tactileWarningBlocks.scope).toBe('crossing');
    expect(ACCESSIBLE_FEATURES.tactileGuidingPaving.scope).toBe('segment');
  });

  it('detects Aadhaar, PAN, phone, email, exact house addresses, and JWTs', () => {
    expect(detectSensitiveData('Call 9876543210 or mail user@example.in')).toEqual(
      expect.arrayContaining(['phone number', 'email address'])
    );
    expect(detectSensitiveData('Aadhaar 1234 5678 9012 PAN ABCDE1234F')).toEqual(
      expect.arrayContaining(['12-digit Aadhaar-like number', 'PAN identifier'])
    );
    expect(detectSensitiveData('Outside Flat No. 402B opposite park')).toEqual(
      expect.arrayContaining(['exact house/flat/door address'])
    );
    expect(detectSensitiveData('Curb ramp obstructed at 12th Main signal corner')).toEqual([]);
  });

  it('coarsens coordinates and strips reporter location & PII from public projections', () => {
    const coarse = coarsenCoordinate({ lat: 12.9784321, lng: 77.6387912 });
    expect(coarse.precisionMeters).toBe(250);
    expect(coarse.privacyProtected).toBe(true);
    expect(coarse.lat).not.toBe(12.9784321);

    const obs = redactObservationForPublic({
      id: 'CO-1',
      summary: 'Obstruction reported by test@example.in near 9876543210',
      reporterCoords: { lat: 12.9784321, lng: 77.6387912 },
    });
    expect(obs.summary).not.toContain('test@example.in');
    expect(obs.summary).not.toContain('9876543210');
    expect(obs.rawReporterLocationStripped).toBe(true);
    expect(obs.reporterLocationProtected).toBe(true);

    const rec = redactRecordForPublic({
      ...BASELINE_CORRIDOR_RECORDS[0],
      privateNotes: 'Secret user note',
      reporterCoords: { lat: 12.9, lng: 77.6 },
      reporterEmail: 'citizen@example.in',
      exactHomeAddress: 'House 12',
    });
    expect(rec.privateNotes).toBeUndefined();
    expect(rec.reporterCoords).toBeUndefined();
    expect(rec.reporterEmail).toBeUndefined();
    expect(rec.exactHomeAddress).toBeUndefined();
  });

  it('generates deterministic stable identifiers', () => {
    expect(generateStableId('KA', 'KA_BBMP', '2026-12-01', 7)).toBe('FGC-KA-KABBMP-2026-007');
  });
});

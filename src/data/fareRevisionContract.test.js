import { describe, expect, it } from 'vitest';
import {
  FARE_RECORD_STATUSES,
  isOfficialHttpsUrl,
  isValidIsoDate,
  validateAuthorityModel,
  validateEffectiveDatesModel,
  validateFareRevisionRecord,
  validateGeographyModel,
} from './fareRevisionContract.js';
import {
  FARE_REVISION_DUPLICATE_FIXTURES,
  FARE_REVISION_GLOSSARY,
  FARE_REVISION_RECORDS,
} from './fareRevisionRecords.js';

describe('fareRevisionContract & fixtures (#3824)', () => {
  it('validates all bundled fare revision records cleanly', () => {
    expect(FARE_REVISION_RECORDS.length).toBeGreaterThanOrEqual(5);
    for (const record of FARE_REVISION_RECORDS) {
      expect(validateFareRevisionRecord(record), `Record ${record.id}`).toEqual([]);
    }
    expect(FARE_REVISION_DUPLICATE_FIXTURES.length).toBeGreaterThan(FARE_REVISION_RECORDS.length);
    expect(FARE_REVISION_GLOSSARY.length).toBeGreaterThanOrEqual(5);
  });

  it('validates ISO dates and official HTTPS URLs strictly', () => {
    expect(isValidIsoDate('2026-12-01')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('not-a-date')).toBe(false);

    expect(isOfficialHttpsUrl('https://mybmtc.karnataka.gov.in/circular.pdf')).toBe(true);
    expect(isOfficialHttpsUrl('http://mybmtc.karnataka.gov.in/')).toBe(false);
    expect(isOfficialHttpsUrl('https://delhimetrorail.com/fare', ['delhimetrorail.com'])).toBe(true);
    expect(isOfficialHttpsUrl('https://unofficial-blog.example.com/fare', ['delhimetrorail.com'])).toBe(false);
  });

  it('rejects malformed authority, geography, and effective date models', () => {
    expect(validateAuthorityModel({ id: 'Bad Id', name: 'X', mode: 'plane', officialPortalUrl: 'http://x.in' }).length).toBeGreaterThan(0);
    expect(validateGeographyModel({ level: 'planet', state: 'Narnia', city: '', zoneOrCorridor: '' }).length).toBeGreaterThan(0);
    expect(validateEffectiveDatesModel({ publicationDate: 'bad', amendmentHistory: 'not-array' }).length).toBeGreaterThan(0);
  });

  it('preserves null fare/concession fields for incomplete or conflicting records without inventing values', () => {
    const unverified = FARE_REVISION_RECORDS.find((r) => r.status === FARE_RECORD_STATUSES.UNVERIFIED);
    expect(unverified).toBeDefined();
    expect(unverified.dates.publicationDate).toBeNull();
    expect(unverified.dates.effectiveDate).toBeNull();
    expect(unverified.fareSlabs[0].previousFareInr).toBeNull();
    expect(unverified.fareSlabs[0].revisedFareInr).toBeNull();
    expect(unverified.concessions[0].discountSummary).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import {
  COMPARISON_RECORDS,
  compareFacilities,
  comparisonFreshness,
  correctionIssueUrl,
  ingestComparisonRecords,
  searchComparisons,
  validateComparisonRecord,
} from './comparison.js';

describe('published diagnostic comparison records', () => {
  it('validates the catalog and imports duplicate records idempotently', () => {
    expect(COMPARISON_RECORDS.every(validateComparisonRecord)).toBe(true);
    expect(ingestComparisonRecords([...COMPARISON_RECORDS, structuredClone(COMPARISON_RECORDS[0])]))
      .toHaveLength(COMPARISON_RECORDS.length);
  });

  it('rejects conflicting IDs, invalid dates and non-official source URLs', () => {
    const changed = structuredClone(COMPARISON_RECORDS[0]);
    changed.publishedPrice.amount += 1;
    expect(() => ingestComparisonRecords([COMPARISON_RECORDS[0], changed]))
      .toThrow('Conflicting diagnostic comparison record ID.');

    const invalidDate = structuredClone(COMPARISON_RECORDS[0]);
    invalidDate.source.publicationDate = '2025-02-30';
    expect(validateComparisonRecord(invalidDate)).toBe(false);

    const unsafeUrl = structuredClone(COMPARISON_RECORDS[0]);
    unsafeUrl.source.url = 'https://example.com/rates';
    expect(validateComparisonRecord(unsafeUrl)).toBe(false);
  });

  it('shows an old published price as stale and unreviewed records as unverified', () => {
    const record = structuredClone(COMPARISON_RECORDS[0]);
    const now = new Date('2026-12-29T00:00:00Z');
    expect(comparisonFreshness(record, now)).toBe('stale');
    record.source.reviewStatus = 'needs_review';
    expect(comparisonFreshness(record, now)).toBe('unverified');
    record.source.reviewStatus = 'retired';
    expect(comparisonFreshness(record, now)).toBe('retired');
  });

  it('combines text, jurisdiction and facility filters with deterministic ordering', () => {
    const rows = searchComparisons(COMPARISON_RECORDS, {
      query: 'CBC Assam',
      state: 'Assam',
      facilityId: 'ASSAM-TEZPUR-MCH',
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe('DTP-ASSAM-TEZPUR-CBC');
    expect(compareFacilities(COMPARISON_RECORDS)[0].records.map((row) => row.facility))
      .toEqual(['Diphu Medical College & Hospital', 'Tezpur Medical College & Hospital']);
  });

  it('creates a correction link with only the public record ID and privacy reminder', () => {
    const url = new URL(correctionIssueUrl(COMPARISON_RECORDS[0]));
    expect(url.searchParams.get('title')).toContain(COMPARISON_RECORDS[0].id);
    expect(url.searchParams.get('body')).toContain('Do not include patient information');
    expect(url.searchParams.get('body')).not.toContain('patient name:');
  });
});

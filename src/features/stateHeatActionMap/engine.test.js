import { describe, it, expect } from 'vitest';
import { HEAT_CATALOG } from './catalog.js';
import {
  buildPrintableSummary,
  evaluateRecordStatus,
  filterHeatRecords,
  parseAndEnrichCatalog,
  resolveAccessibleAlternative,
  resolveAuthorityGuide,
  summarizeRecords,
} from './engine.js';

describe('stateHeatActionMap engine', () => {
  const enriched = parseAndEnrichCatalog(HEAT_CATALOG, '2026-12-27');

  it('validates and enriches the full catalog without errors', () => {
    expect(enriched.length).toBe(HEAT_CATALOG.length);
    const stats = summarizeRecords(enriched);
    expect(stats.official).toBeGreaterThanOrEqual(6);
    expect(stats.sample).toBeGreaterThanOrEqual(3);
    expect(stats.flagged).toBeGreaterThanOrEqual(3);
  });

  it('flags Delhi conflict, Sambalpur unavailable, Ahmedabad stale and cancelled records', () => {
    const byId = Object.fromEntries(enriched.map((r) => [r.id, r]));
    expect(byId['dl-ddma-hap'].status.primaryStatus).toBe('conflict');
    expect(byId['od-sambalpur-unavailable'].status.primaryStatus).toBe('unavailable');
    expect(byId['gj-amd-demo-piyau'].status.primaryStatus).toBe('stale');
    expect(byId['gj-amd-demo-cancelled'].status.primaryStatus).toBe('cancelled');
    expect(byId['up-lko-demo-hall'].status.primaryStatus).toBe('current');
  });

  it('evaluates cooling centre freshness with a 14-day review window', () => {
    const sample = HEAT_CATALOG.find((r) => r.id === 'up-lko-demo-hall');
    expect(evaluateRecordStatus(sample, '2026-12-27').primaryStatus).toBe('current');
    expect(evaluateRecordStatus(sample, '2027-01-15').primaryStatus).toBe('stale');
    // Date before lastVerified is also treated as stale/invalid clock
    expect(evaluateRecordStatus(sample, '2026-12-01').flags).toContain('stale');
  });

  it('filters by state, district, department, accessibility, water, and search query', () => {
    expect(filterHeatRecords(enriched, { stateCode: 'OD' }).length).toBe(2);
    expect(filterHeatRecords(enriched, { stateCode: 'UP', district: 'Lucknow' }).length).toBe(2);
    expect(filterHeatRecords(enriched, { department: 'labour' }).map((r) => r.id)).toEqual([
      'mh-nagpur-labour',
    ]);
    expect(filterHeatRecords(enriched, { accessibleOnly: true }).every((r) => r.amenities.stepFree)).toBe(true);
    expect(filterHeatRecords(enriched, { waterOnly: true }).every((r) => r.amenities.water)).toBe(true);
    expect(filterHeatRecords(enriched, { search: 'Jal Chhatra' }).map((r) => r.id)).toEqual([
      'od-dhenkanal-jal-chhatra',
    ]);
    expect(filterHeatRecords(enriched, { stateCode: 'JK', district: 'NonExistent' })).toEqual([]);
  });

  it('resolves an accessible alternative for non-step-free and cancelled centres', () => {
    const busStop = enriched.find((r) => r.id === 'up-lko-demo-busstop');
    const alt = resolveAccessibleAlternative(busStop, enriched);
    expect(alt?.id).toBe('up-lko-demo-hall');
    expect(alt?.amenities.stepFree).toBe(true);

    const cancelled = enriched.find((r) => r.id === 'gj-amd-demo-cancelled');
    expect(resolveAccessibleAlternative(cancelled, enriched)?.id).toBe('up-lko-demo-hall');
  });

  it('returns explicit national fallback for unlisted states/UTs', () => {
    const delhi = resolveAuthorityGuide('DL');
    expect(delhi.isFallback).toBe(false);
    expect(delhi.portalUrl).toContain('ddma.delhi.gov.in');

    const fallback = resolveAuthorityGuide('ZZ');
    expect(fallback.isFallback).toBe(true);
    expect(fallback.portalUrl).toContain('ndma.gov.in');
  });

  it('builds a privacy-safe printable summary containing masked references only', () => {
    const hall = enriched.find((r) => r.id === 'up-lko-demo-hall');
    const text = buildPrintableSummary({
      record: hall,
      today: '2026-12-27',
      notes: [
        {
          maskedReference: '*********8472',
          note: 'Near bus stand [REDACTED_PHONE]',
          createdAt: '2026-12-27T10:00:00Z',
        },
      ],
    });
    expect(text).toContain('Non-Real-Time');
    expect(text).toContain('2026-12-24');
    expect(text).toContain('*********8472');
    expect(text).toContain('[REDACTED_PHONE]');
  });
});

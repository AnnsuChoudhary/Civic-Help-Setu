import { describe, expect, it } from 'vitest';
import { DEMO_DISCLOSURE_RECORDS } from './catalog.js';
import {
  buildRedactedDraftSummary,
  computeHealthSummary,
  daysSince,
  enrichDisclosureRecords,
  evaluateRecordFreshness,
  filterDisclosureRecords,
  getDistrictOptions,
  getTimelineProgress,
  resolveAuthorityRoute,
} from './engine.js';

describe('districtAirPollutionTracker engine', () => {
  it('computes age in days and handles invalid dates safely', () => {
    expect(daysSince('2026-12-20', '2026-12-27')).toBe(7);
    expect(daysSince('2026-04-10', '2026-12-27')).toBeGreaterThan(180);
    expect(daysSince('not-a-date', '2026-12-27')).toBeNull();
    expect(daysSince('', '2026-12-27')).toBeNull();
  });

  it('flags stale (>180d), unavailable, future-dated, and missing-date records accurately', () => {
    const stale = evaluateRecordFreshness(
      { status: 'verified', sourceUrl: 'https://gpcb.gujarat.gov.in/', lastVerifiedAt: '2026-04-10' },
      '2026-12-27',
    );
    expect(stale.effectiveStatus).toBe('stale');
    expect(stale.isStale).toBe(true);
    expect(stale.needsReview).toBe(true);

    const unavailable = evaluateRecordFreshness(
      { status: 'unavailable', sourceUrl: '', lastVerifiedAt: '2026-12-20' },
      '2026-12-27',
    );
    expect(unavailable.effectiveStatus).toBe('unavailable');
    expect(unavailable.needsReview).toBe(true);

    const futureDate = evaluateRecordFreshness(
      { status: 'verified', sourceUrl: 'https://cpcb.gov.in/', lastVerifiedAt: '2027-02-01' },
      '2026-12-27',
    );
    expect(futureDate.effectiveStatus).toBe('incomplete');

    const missingDate = evaluateRecordFreshness(
      { status: 'verified', sourceUrl: 'https://cpcb.gov.in/', lastVerifiedAt: '' },
      '2026-12-27',
    );
    expect(missingDate.effectiveStatus).toBe('incomplete');
  });

  it('computes accurate data-health summary counts across demo records', () => {
    const enriched = enrichDisclosureRecords(DEMO_DISCLOSURE_RECORDS, '2026-12-27');
    const summary = computeHealthSummary(enriched);
    expect(summary.total).toBe(DEMO_DISCLOSURE_RECORDS.length);
    expect(summary.fresh).toBeGreaterThanOrEqual(1);
    expect(summary.stale).toBeGreaterThanOrEqual(1);
    expect(summary.unavailable).toBeGreaterThanOrEqual(1);
    expect(summary.superseded).toBeGreaterThanOrEqual(1);
    expect(summary.attention).toBeGreaterThanOrEqual(summary.stale + summary.unavailable);
  });

  it('filters records by state, district, category, tier, status, and text query', () => {
    const enriched = enrichDisclosureRecords(DEMO_DISCLOSURE_RECORDS, '2026-12-27');

    expect(filterDisclosureRecords(enriched, { state: 'Maharashtra' }).every((r) => r.state === 'Maharashtra')).toBe(true);
    expect(filterDisclosureRecords(enriched, { state: 'Gujarat', district: 'Bharuch' })).toHaveLength(1);
    expect(filterDisclosureRecords(enriched, { status: 'unavailable' })).toHaveLength(1);
    expect(filterDisclosureRecords(enriched, { category: 'chemical_odour_gas' }).length).toBeGreaterThanOrEqual(2);
    expect(filterDisclosureRecords(enriched, { tier: 'regional_authority' }).length).toBeGreaterThanOrEqual(2);
    expect(filterDisclosureRecords(enriched, { query: 'bag-filter' })).toHaveLength(1);
    expect(filterDisclosureRecords(enriched, { query: 'no-such-unit-xyz' })).toHaveLength(0);
  });

  it('returns sorted districts scoped by state', () => {
    const enriched = enrichDisclosureRecords(DEMO_DISCLOSURE_RECORDS, '2026-12-27');
    const mhDistricts = getDistrictOptions(enriched, 'Maharashtra');
    expect(mhDistricts).toContain('Pune');
    expect(mhDistricts).not.toContain('Bharuch');
  });

  it('routes NCR districts through CAQM, emergency chemical leaks through 112, and escalations through CPGRAMS', () => {
    const ncr = resolveAuthorityRoute({
      state: 'Uttar Pradesh',
      district: 'Gautam Buddh Nagar',
      category: 'furnace_kiln_fuel',
    });
    expect(ncr.inNcr).toBe(true);
    expect(ncr.steps.some((s) => s.authority.includes('CAQM'))).toBe(true);

    const nonNcrUp = resolveAuthorityRoute({
      state: 'Uttar Pradesh',
      district: 'Kanpur Nagar',
      category: 'stack_smoke',
    });
    expect(nonNcrUp.inNcr).toBe(false);

    const chem = resolveAuthorityRoute({
      state: 'Gujarat',
      district: 'Bharuch',
      category: 'chemical_odour_gas',
      noPriorResponse: true,
    });
    expect(chem.emergency).toBe(true);
    expect(chem.steps[0].authority).toContain('112');
    expect(chem.steps.some((s) => s.authority.includes('CPGRAMS'))).toBe(true);
  });

  it('falls back cleanly for an unlisted state or UT', () => {
    const route = resolveAuthorityRoute({
      state: 'Unknown UT',
      district: 'Sample District',
      category: 'stack_smoke',
    });
    expect(route.primaryAuthority).toContain('CPCB');
    expect(route.steps.some((s) => s.url === 'https://cpcb.gov.in/')).toBe(true);
  });

  it('builds timeline progress and redacted printable draft summary', () => {
    const timeline = getTimelineProgress('site_inspection');
    expect(timeline.find((s) => s.id === 'site_inspection').state).toBe('current');
    expect(timeline.find((s) => s.id === 'draft_prepared').state).toBe('completed');
    expect(timeline.find((s) => s.id === 'action_disclosure').state).toBe('upcoming');

    const summary = buildRedactedDraftSummary({
      state: 'Delhi',
      district: 'North West Delhi',
      category: 'stack_smoke',
      observedDate: '2026-12-26',
      keepAnonymous: true,
      maskExactLocation: true,
      complainantLabel: 'Riya Sharma',
      landmarkNote: 'Flat 12B near main market',
      observationSummary: 'Call 9876543210 or see SPCB-2026-99881 near 18.5204N, 73.8567E',
    });
    expect(summary).toContain('local_draft_unverified');
    expect(summary).toContain('Anonymous / Withheld locally');
    expect(summary).toContain('[AREA ONLY]');
    expect(summary).not.toContain('9876543210');
    expect(summary).not.toContain('SPCB-2026-99881');
    expect(summary).not.toContain('18.5204N');
    expect(summary).not.toContain('Riya Sharma');
  });
});

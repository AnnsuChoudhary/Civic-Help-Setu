import { describe, it, expect } from 'vitest';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_WARD_RECORDS,
  OFFICIAL_SOURCE_REFERENCES,
} from './catalog.js';
import {
  buildPrintableDraftSummary,
  buildRecurringIssueGroups,
  evaluateRecordFreshness,
  filterWardRecords,
  groupSourcesByTier,
  resolveComplaintChannels,
  splitOfficialAndCitizenRecords,
  summarizeMonitorMetrics,
} from './engine.js';

describe('evaluateRecordFreshness', () => {
  it('keeps unverified citizen reports unverified and never official findings', () => {
    const result = evaluateRecordFreshness(
      {
        recordCategory: 'citizen_report',
        verificationStatus: 'verified', // even if tampered input claims verified
        publishedAt: '2026-12-20',
        lastVerifiedAt: '2026-12-20',
      },
      DEFAULT_AS_OF_DATE,
    );
    expect(result.effectiveStatus).toBe('unverified');
    expect(result.isCitizenUnverified).toBe(true);
    expect(result.isOfficialFinding).toBe(false);
  });

  it('marks verified records older than 180 days as stale', () => {
    const result = evaluateRecordFreshness(
      {
        recordCategory: 'inspection_record',
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-04-01',
      },
      '2026-12-27',
    );
    expect(result.effectiveStatus).toBe('stale');
    expect(result.isStale).toBe(true);
    expect(result.ageDays).toBeGreaterThan(180);
  });

  it('marks verified records between 91 and 180 days as aging without losing verified status', () => {
    const result = evaluateRecordFreshness(
      {
        recordCategory: 'site_notice',
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-09-01',
      },
      '2026-12-27',
    );
    expect(result.effectiveStatus).toBe('verified');
    expect(result.isAging).toBe(true);
    expect(result.isStale).toBe(false);
  });

  it('handles revoked, superseded, unavailable, conflicting, and incomplete states', () => {
    expect(
      evaluateRecordFreshness({ recordCategory: 'site_notice', verificationStatus: 'revoked', revokedAt: '2026-02-04' }).effectiveStatus,
    ).toBe('revoked');
    expect(
      evaluateRecordFreshness({ recordCategory: 'site_notice', verificationStatus: 'superseded' }).effectiveStatus,
    ).toBe('superseded');
    expect(
      evaluateRecordFreshness({ recordCategory: 'inspection_record', verificationStatus: 'unavailable' }).effectiveStatus,
    ).toBe('unavailable');
    expect(
      evaluateRecordFreshness({ recordCategory: 'site_notice', verificationStatus: 'conflicting' }).effectiveStatus,
    ).toBe('conflicting');
    expect(
      evaluateRecordFreshness({ recordCategory: 'corrective_action', verificationStatus: 'verified', lastVerifiedAt: '' }).effectiveStatus,
    ).toBe('incomplete');
    expect(evaluateRecordFreshness(null).effectiveStatus).toBe('unavailable');
  });
});

describe('separation, filtering, and recurring tracker', () => {
  it('strictly splits official records from unverified citizen reports', () => {
    const { officialRecords, citizenRecords } = splitOfficialAndCitizenRecords(DEMO_WARD_RECORDS);
    expect(officialRecords.length).toBeGreaterThan(0);
    expect(citizenRecords.length).toBeGreaterThan(0);
    expect(officialRecords.every((r) => r.recordCategory !== 'citizen_report')).toBe(true);
    expect(citizenRecords.every((r) => r.recordCategory === 'citizen_report' && r.isOfficialFinding === false)).toBe(true);
  });

  it('filters across state, category, status, and search query', () => {
    const dlInspections = filterWardRecords(DEMO_WARD_RECORDS, {
      state: 'DL',
      recordCategory: 'inspection_record',
    });
    expect(dlInspections.map((r) => r.id)).toEqual(['demo-dl-02']);

    const staleOnly = filterWardRecords(DEMO_WARD_RECORDS, { verificationStatus: 'stale' });
    expect(staleOnly.some((r) => r.id === 'demo-mh-01')).toBe(true);

    const searchRes = filterWardRecords(DEMO_WARD_RECORDS, { query: 'Metro Feeder' });
    expect(searchRes.length).toBe(2);
  });

  it('never promotes repeated unverified citizen reports into official findings or confirmed violations', () => {
    const repeatedCitizenOnly = [
      {
        id: 'c1',
        recordCategory: 'citizen_report',
        state: 'DL',
        district: 'Central Delhi',
        ward: 'Demo Ward X',
        corridor: 'Test Lane',
        linkedIssueKey: 'REPEAT-1',
        verificationStatus: 'unverified',
        publishedAt: '2026-12-01',
      },
      {
        id: 'c2',
        recordCategory: 'citizen_report',
        state: 'DL',
        district: 'Central Delhi',
        ward: 'Demo Ward X',
        corridor: 'Test Lane',
        linkedIssueKey: 'REPEAT-1',
        verificationStatus: 'unverified',
        publishedAt: '2026-12-05',
      },
    ];
    const groups = buildRecurringIssueGroups(repeatedCitizenOnly);
    expect(groups).toHaveLength(1);
    expect(groups[0].unverifiedCitizenReports).toHaveLength(2);
    expect(groups[0].isRecurringCitizenPattern).toBe(true);
    expect(groups[0].hasOfficialInspection).toBe(false);
    expect(groups[0].confirmedViolation).toBe(false);
  });

  it('computes separated metrics accurately', () => {
    const metrics = summarizeMonitorMetrics(DEMO_WARD_RECORDS);
    expect(metrics.total).toBe(DEMO_WARD_RECORDS.length);
    expect(metrics.unverifiedCitizenReports).toBe(3);
    expect(metrics.siteNotices).toBe(4);
    expect(metrics.officialInspections).toBe(3);
    expect(metrics.correctiveActions).toBe(2);
    expect(metrics.staleOrFlagged).toBeGreaterThanOrEqual(4);
  });
});

describe('authority routing, sources, and printable summary', () => {
  it('routes state/district/department variations and falls back when unmatched', () => {
    const dlChannels = resolveComplaintChannels({ state: 'DL', district: 'Central Delhi', department: 'spcb' });
    expect(dlChannels.some((c) => c.id === 'ch-dl-dpcc')).toBe(true);

    const noidaChannels = resolveComplaintChannels({
      state: 'UP',
      district: 'Gautam Buddha Nagar (Noida)',
      department: 'development_authority',
    });
    expect(noidaChannels.some((c) => c.id === 'ch-up-noida')).toBe(true);

    // Requesting airshed in Karnataka falls back to state + national CPGRAMS
    const fallback = resolveComplaintChannels({ state: 'KA', district: 'Bengaluru Urban', department: 'airshed' });
    expect(fallback.every((c) => c.isFallbackMatch)).toBe(true);
    expect(fallback.some((c) => c.id === 'ch-national-cpgrams')).toBe(true);
  });

  it('groups official sources by jurisdiction tier with safe URLs and freshness', () => {
    const groups = groupSourcesByTier(OFFICIAL_SOURCE_REFERENCES);
    expect(groups.some((g) => g.id === 'national')).toBe(true);
    expect(groups.some((g) => g.id === 'regional')).toBe(true);
    expect(groups.some((g) => g.id === 'state')).toBe(true);
    const rules2025 = groups
      .flatMap((g) => g.sources)
      .find((s) => s.id === 'moefcc-cd-rules-2025');
    expect(rules2025.safeUrl).toContain('moef.gov.in');
    expect(rules2025.effectiveAt).toBe('2026-04-01');
  });

  it('builds a redacted printable draft summary explicitly stamped unsubmitted', () => {
    const summary = buildPrintableDraftSummary(
      {
        state: 'DL',
        district: 'Central Delhi',
        department: 'municipal',
        wardOrCorridor: 'Ward 104 near Sample Gate, call 9876543210',
        observedDate: '2026-12-20',
        observationSummary: 'Truck DL01AB1234 dumping uncovered rubble near 28.6139N, 77.2090E.',
        externalUrl: 'https://mcdonline.nic.in/status?token=secret123#frag',
      },
      resolveComplaintChannels({ state: 'DL', district: 'Central Delhi', department: 'municipal' }),
    );
    expect(summary.text).toContain('NOT SUBMITTED TO ANY GOVERNMENT PORTAL');
    expect(summary.text).not.toContain('9876543210');
    expect(summary.text).not.toContain('DL01AB1234');
    expect(summary.text).not.toContain('token=secret123');
    expect(summary.redactedFields.length).toBeGreaterThan(0);
  });
});

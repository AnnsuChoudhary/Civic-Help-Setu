import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';
import {
  buildCorrectionReportMarkdown,
  buildSanitizedComplaintDraft,
  computeChecklistProgress,
  evaluateSourceFreshness,
  exportFollowUpsToCsv,
  exportFollowUpsToJson,
  filterSources,
  getHydratedEscalationLadder,
  resolveAmbulanceRoute,
} from './engine.js';

const REF_DATE = '2026-12-30';

describe('evaluateSourceFreshness', () => {
  it('marks recent sources fresh, >90d aging, >180d stale, and future dates explicitly', () => {
    const fresh = evaluateSourceFreshness(
      { url: 'https://112.gov.in/', lastVerifiedDate: '2026-12-20', status: 'active' },
      REF_DATE
    );
    expect(fresh.status).toBe('fresh');
    expect(fresh.ageDays).toBe(10);
    expect(fresh.clickableUrl).toBe('https://112.gov.in/');

    const aging = evaluateSourceFreshness(
      { url: 'https://ap.gov.in/', lastVerifiedDate: '2026-09-10', status: 'active' },
      REF_DATE
    );
    expect(aging.status).toBe('aging');

    const stale = evaluateSourceFreshness(
      { url: 'https://up.gov.in/', lastVerifiedDate: '2026-04-12', status: 'active' },
      REF_DATE
    );
    expect(stale.status).toBe('stale');
    expect(stale.ageDays).toBeGreaterThan(180);

    const future = evaluateSourceFreshness(
      { url: 'https://nhm.gov.in/', lastVerifiedDate: '2027-01-15', status: 'active' },
      REF_DATE
    );
    expect(future.status).toBe('future_dated');
  });

  it('withholds clickable links for unavailable or non-HTTPS records and flags conflicts/superseded', () => {
    const legacyHttp = evaluateSourceFreshness(
      {
        url: 'http://legacy.example.invalid/tariff',
        lastVerifiedDate: '2026-12-01',
        status: 'active',
      },
      REF_DATE
    );
    expect(legacyHttp.status).toBe('unavailable');
    expect(legacyHttp.clickableUrl).toBe('');

    const conflicting = evaluateSourceFreshness(
      OFFICIAL_SOURCES.find((s) => s.id === 'src-edge-conflicting-dual'),
      REF_DATE
    );
    expect(conflicting.status).toBe('conflicting');

    const superseded = evaluateSourceFreshness(
      OFFICIAL_SOURCES.find((s) => s.id === 'src-edge-superseded-tariff'),
      REF_DATE
    );
    expect(superseded.status).toBe('superseded');
  });
});

describe('resolveAmbulanceRoute', () => {
  it('returns central, state, district, and local-body roles with official links', () => {
    const route = resolveAmbulanceRoute(
      {
        stateId: 'maharashtra',
        serviceTier: 'emergency_108_112',
        issueType: 'no_dispatch_or_delay',
        localContext: 'urban_municipal',
        isEmergency: true,
        hasWrittenSlip: false,
      },
      REF_DATE
    );

    expect(route.levelBreakdown.map((l) => l.level)).toEqual([
      'local_body',
      'district',
      'state',
      'central',
    ]);
    expect(route.warnings.some((w) => w.includes('Immediate safety priority'))).toBe(true);
    expect(route.matchedSources.some((s) => s.id === 'src-erss-112')).toBe(true);
    expect(route.matchedSources.some((s) => s.id === 'src-state-maharashtra')).toBe(true);
  });

  it('flags multi-agency overlap in NCT of Delhi and stale sources in Uttar Pradesh', () => {
    const delhi = resolveAmbulanceRoute(
      {
        stateId: 'delhi',
        serviceTier: 'emergency_108_112',
        issueType: 'refusal_or_denial',
        localContext: 'district_hospital',
      },
      REF_DATE
    );
    expect(delhi.warnings.some((w) => w.includes('Multi-agency overlap'))).toBe(true);
    expect(delhi.matchedSources.some((s) => s.id === 'src-state-delhi-cats')).toBe(true);

    const up = resolveAmbulanceRoute(
      {
        stateId: 'uttar_pradesh',
        serviceTier: 'maternal_infant_102',
        issueType: 'no_dispatch_or_delay',
        localContext: 'rural_phc_chc',
      },
      REF_DATE
    );
    expect(up.warnings.some((w) => w.toLowerCase().includes('stale'))).toBe(true);
  });

  it('splits jurisdiction for private ambulance overcharging and adds MoRTH for highways', () => {
    const privateRoute = resolveAmbulanceRoute(
      {
        stateId: 'karnataka',
        serviceTier: 'private_or_paid',
        issueType: 'overcharging_or_cash_demand',
        localContext: 'private_hospital',
      },
      REF_DATE
    );
    expect(privateRoute.matchedSources.some((s) => s.id === 'src-ejagriti')).toBe(true);
    expect(privateRoute.warnings.some((w) => w.includes('Jurisdiction split'))).toBe(true);

    const highwayRoute = resolveAmbulanceRoute(
      {
        stateId: 'tamilnadu',
        serviceTier: 'emergency_108_112',
        issueType: 'no_dispatch_or_delay',
        localContext: 'highway_or_transit',
      },
      REF_DATE
    );
    expect(highwayRoute.matchedSources.some((s) => s.id === 'src-morth-good-samaritan')).toBe(true);
  });

  it('falls back transparently to generic India profile for unknown state IDs and warns on missing referral slip', () => {
    const route = resolveAmbulanceRoute(
      {
        stateId: 'unknown-ut',
        serviceTier: 'inter_facility_referral',
        issueType: 'referral_transfer_gap',
        localContext: 'rural_phc_chc',
        hasWrittenSlip: false,
      },
      REF_DATE
    );
    expect(route.state.id).toBe('other_india');
    expect(route.warnings.some((w) => w.includes('fallback profile'))).toBe(true);
    expect(route.warnings.some((w) => w.includes('No written referral slip'))).toBe(true);
  });

  it('resolves every defined state profile cleanly', () => {
    STATE_PROFILES.forEach((profile) => {
      const route = resolveAmbulanceRoute(
        {
          stateId: profile.id,
          serviceTier: 'emergency_108_112',
          issueType: 'no_dispatch_or_delay',
          localContext: 'district_hospital',
        },
        REF_DATE
      );
      expect(route.matchedSources.length).toBeGreaterThanOrEqual(2);
    });
  });
});

describe('checklist, drafts, filtering, ladder, and exports', () => {
  it('computes checklist progress ignoring duplicates and unknown IDs', () => {
    const progress = computeChecklistProgress(['doc-timeline', 'doc-timeline', 'fake-id']);
    expect(progress.completed).toBe(1);
    expect(progress.total).toBe(6);
    expect(progress.percent).toBe(17);
  });

  it('redacts sensitive details in complaint drafts and correction markdown', () => {
    const route = resolveAmbulanceRoute(
      {
        stateId: 'kerala',
        serviceTier: 'emergency_108_112',
        issueType: 'overcharging_or_cash_demand',
        localContext: 'district_hospital',
      },
      REF_DATE
    );
    const draft = buildSanitizedComplaintDraft({
      route,
      eventDate: '2026-12-20',
      note: 'Caller phone 9876543210, Aadhaar 1234 5678 9012, vehicle KL01AB1234, TRIP-998877',
    });
    expect(draft).not.toContain('9876543210');
    expect(draft).not.toContain('1234 5678 9012');
    expect(draft).not.toContain('KL01AB1234');
    expect(draft).not.toContain('TRIP-998877');
    expect(draft).toContain('[REDACTED_PHONE]');
    expect(draft).toContain('[REDACTED_VEHICLE_NO]');

    const md = buildCorrectionReportMarkdown({
      category: 'stale_source',
      sourceId: 'src-state-up-stale',
      geography: 'Uttar Pradesh',
      observedDate: '2026-12-30',
      suggestedUrl: 'https://up.gov.in/health?token=secret#frag',
      summary: 'Old link seen; contact test@example.org for details.',
    });
    expect(md).toContain('https://up.gov.in/health');
    expect(md).not.toContain('token=secret');
    expect(md).not.toContain('test@example.org');
  });

  it('filters sources accurately and hydrates the escalation ladder', () => {
    expect(filterSources({ freshnessFilter: 'stale', referenceDate: REF_DATE }).some((s) => s.id === 'src-state-up-stale')).toBe(true);
    expect(filterSources({ level: 'central', query: 'e-jagriti', referenceDate: REF_DATE }).length).toBe(1);
    expect(filterSources({ freshnessFilter: 'unavailable', referenceDate: REF_DATE }).length).toBe(1);

    const ladder = getHydratedEscalationLadder(REF_DATE);
    expect(ladder).toHaveLength(4);
    expect(ladder[3].sources.some((s) => s.id === 'src-cpgrams')).toBe(true);
  });

  it('neutralizes CSV formula injection and wraps JSON exports safely', () => {
    const csv = exportFollowUpsToCsv([
      {
        id: 'loc-1',
        shortLabel: '=CMD|calc',
        stateId: 'maharashtra',
        districtHint: '+SUM(A1:A2)',
        serviceTier: 'emergency_108_112',
        issueType: 'no_dispatch_or_delay',
        localContext: 'district_hospital',
        stage: 'draft_prepared',
        eventDate: '2026-12-20',
        nextReviewDate: '',
        writtenSlipReceived: false,
        safeNotes: '@evil',
      },
    ]);
    expect(csv).toContain('"\'=CMD|calc"');
    expect(csv).toContain('"\'+SUM(A1:A2)"');
    expect(csv).toContain('"\'@evil"');

    const json = JSON.parse(exportFollowUpsToJson([]));
    expect(json.dataKind).toBe('local_draft_unverified');
    expect(json.issueRef).toBe('#6933');
  });
});

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AS_OF_DATE,
  DEMO_COLLECTION_ROUTES,
  OFFICIAL_SOURCE_REFERENCES,
  PRODUCER_TAKEBACK_RULES,
} from './catalog.js';
import {
  buildLocalReportSummary,
  evaluateReceiptReadiness,
  evaluateSourceFreshness,
  filterTakebackRoutes,
  groupRulesByJurisdiction,
  routeAuthorityGuidance,
  summarizeDataHealth,
} from './engine.js';

describe('ewasteTakebackNavigator engine', () => {
  it('classifies verified, stale, unavailable, conflicting, superseded, and future/missing dates', () => {
    expect(
      evaluateSourceFreshness(
        { url: 'https://cpcb.nic.in/e-waste/', lastVerifiedAt: '2026-12-20', verificationStatus: 'verified' },
        DEFAULT_AS_OF_DATE,
      ).status,
    ).toBe('verified');

    const stale = evaluateSourceFreshness(
      { url: 'https://mpcb.gov.in/', lastVerifiedAt: '2026-01-01', verificationStatus: 'verified' },
      DEFAULT_AS_OF_DATE,
    );
    expect(stale.status).toBe('stale');
    expect(stale.needsRecheck).toBe(true);
    expect(stale.ageDays).toBeGreaterThan(180);

    expect(
      evaluateSourceFreshness(
        { url: 'https://wbocmms.nic.in/', lastVerifiedAt: null, verificationStatus: 'unavailable' },
        DEFAULT_AS_OF_DATE,
      ).status,
    ).toBe('unavailable');

    expect(
      evaluateSourceFreshness(
        { url: 'https://mpcb.gov.in/', lastVerifiedAt: '2026-08-01', verificationStatus: 'conflicting' },
        DEFAULT_AS_OF_DATE,
      ).status,
    ).toBe('conflicting');

    const superseded = evaluateSourceFreshness(
      {
        url: 'https://tnpcb.gov.in/',
        lastVerifiedAt: '2024-02-15',
        verificationStatus: 'superseded',
        supersededBy: 'Latest edition',
      },
      DEFAULT_AS_OF_DATE,
    );
    expect(superseded.status).toBe('superseded');
    expect(superseded.reason).toContain('Latest edition');

    expect(
      evaluateSourceFreshness(
        { url: 'https://cpcb.nic.in/e-waste/', lastVerifiedAt: '2027-05-01', verificationStatus: 'verified' },
        DEFAULT_AS_OF_DATE,
      ).status,
    ).toBe('incomplete');

    expect(
      evaluateSourceFreshness(
        { url: '', lastVerifiedAt: '2026-12-20', verificationStatus: 'verified' },
        DEFAULT_AS_OF_DATE,
      ).status,
    ).toBe('unavailable');
  });

  it('filters sample routes by state, district, audience, department, status, and search query', () => {
    const mh = filterTakebackRoutes(DEMO_COLLECTION_ROUTES, { state: 'Maharashtra' }, DEFAULT_AS_OF_DATE);
    expect(mh.length).toBe(2);

    const pune = filterTakebackRoutes(
      DEMO_COLLECTION_ROUTES,
      { state: 'Maharashtra', district: 'Pune' },
      DEFAULT_AS_OF_DATE,
    );
    expect(pune).toHaveLength(1);
    expect(pune[0].id).toBe('demo-mh-pune-producer');

    const bulk = filterTakebackRoutes(
      DEMO_COLLECTION_ROUTES,
      { audience: 'bulk_consumer', verificationStatus: 'verified' },
      DEFAULT_AS_OF_DATE,
    );
    expect(bulk.map((r) => r.id)).toEqual(['demo-ka-bengaluru-recycler']);

    const empty = filterTakebackRoutes(
      DEMO_COLLECTION_ROUTES,
      { query: 'nonexistent-city-xyz' },
      DEFAULT_AS_OF_DATE,
    );
    expect(empty).toHaveLength(0);
  });

  it('summarizes health metrics accurately across sources and demo routes', () => {
    const routeHealth = summarizeDataHealth(DEMO_COLLECTION_ROUTES, DEFAULT_AS_OF_DATE);
    expect(routeHealth.total).toBe(DEMO_COLLECTION_ROUTES.length);
    expect(routeHealth.verified).toBe(2);
    expect(routeHealth.stale).toBe(1);
    expect(routeHealth.superseded).toBe(1);
    expect(routeHealth.unavailable).toBe(1);
    expect(routeHealth.conflicting).toBe(1);
    expect(routeHealth.needsAttention).toBe(4);

    const srcHealth = summarizeDataHealth(OFFICIAL_SOURCE_REFERENCES, DEFAULT_AS_OF_DATE);
    expect(srcHealth.incomplete).toBe(1);
  });

  it('routes guidance by audience, state, district, and department variation', () => {
    const bulk = routeAuthorityGuidance({
      audience: 'bulk_consumer',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      department: 'it_telecom_public_office',
    });
    expect(bulk.audience.eprPortalRegistrationRequired).toBe(false);
    expect(bulk.stateAuthority.authorityName).toContain('KSPCB');
    expect(bulk.department.id).toBe('it_telecom_public_office');
    expect(bulk.steps.some((step) => step.includes('Bengaluru Urban'))).toBe(true);
    expect(bulk.officialStatusNote).toContain('does not verify eligibility');
  });

  it('groups rules by jurisdiction tier and evaluates receipt readiness', () => {
    const groups = groupRulesByJurisdiction(PRODUCER_TAKEBACK_RULES);
    expect(groups.length).toBeGreaterThanOrEqual(4);
    expect(groups[0].id).toBe('national');

    const partial = evaluateReceiptReadiness(['rcpt-entity-name']);
    expect(partial.isReady).toBe(false);
    expect(partial.completedRequired).toBe(1);

    const ready = evaluateReceiptReadiness([
      'rcpt-entity-name',
      'rcpt-device-category',
      'rcpt-date-location',
      'rcpt-data-wiped',
      'rcpt-no-sensitive-share',
    ]);
    expect(ready.isReady).toBe(true);
    expect(ready.missingRequired).toHaveLength(0);
  });

  it('builds redacted local report summaries explicitly marked not submitted', () => {
    const summary = buildLocalReportSummary({
      category: 'fake_cpcb_badge',
      state: 'Maharashtra',
      district: 'Pune',
      observedDate: '2026-12-20',
      claimedEntity: 'Example Recycler Flyer',
      referenceNote: 'List edition 2024',
      claimUrl: 'https://example.org/claim',
      summary: 'Collector claimed CPCB authorization and asked OTP: 123456 on phone 9876543210.',
    });
    expect(summary.valid).toBe(true);
    expect(summary.status).toBe('local_draft_not_submitted');
    expect(summary.label).toContain('NOT SUBMITTED');
    expect(summary.summary).not.toContain('123456');
    expect(summary.summary).not.toContain('9876543210');
    expect(summary.privacyWarnings.length).toBeGreaterThan(0);
    expect(summary.escalationChannels.some((c) => c.url === 'https://pgportal.gov.in/')).toBe(true);
  });
});

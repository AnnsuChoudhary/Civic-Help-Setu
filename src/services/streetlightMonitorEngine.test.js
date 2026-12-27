import { describe, expect, it } from 'vitest';
import { STREETLIGHT_SOURCE_CATALOG } from '../data/streetlightMonitorCatalog.js';
import {
  FIXTURE_CONFLICTING_DUPLICATES,
  FIXTURE_DRAFT_V1,
  FIXTURE_INVALID_DATES,
  FIXTURE_INVALID_URLS,
  FIXTURE_MISSING_FIELDS,
  FIXTURE_PII_TEXTS,
  FIXTURE_STALE_SOURCE,
  FIXTURE_UNAVAILABLE_AUTHORITY_QUERY,
  VALID_SAMPLE_RECORD,
} from '../data/streetlightMonitorFixtures.js';
import {
  computeFieldDiff,
  evaluateFreshness,
  evaluateWardSiteTimeline,
  generateStructuredSummary,
  getStreetlightCatalog,
  ingestCatalogRecords,
  mapIssueToAuthorities,
  migrateDraftV1ToV2,
  rollbackDraftV2ToV1,
  scanSensitiveInput,
  searchStreetlightCatalog,
  validateCorrectionOrAppealPayload,
  validateReviewTransition,
  validateTimelineEntries,
  validateWardCode,
} from './streetlightMonitorEngine.js';

describe('streetlightMonitorEngine (#4294)', () => {
  it('ingests the production catalog, deduplicates identical rows, and rejects conflicts', () => {
    const ingested = ingestCatalogRecords(STREETLIGHT_SOURCE_CATALOG, {
      referenceDate: '2026-12-27',
    });
    expect(ingested.length).toBe(STREETLIGHT_SOURCE_CATALOG.length);

    const deduped = ingestCatalogRecords([VALID_SAMPLE_RECORD, VALID_SAMPLE_RECORD], {
      referenceDate: '2026-12-27',
    });
    expect(deduped).toHaveLength(1);

    expect(() =>
      ingestCatalogRecords(FIXTURE_CONFLICTING_DUPLICATES, { referenceDate: '2026-12-27' }),
    ).toThrow(/Conflicting duplicate/);
  });

  it('rejects missing fields, invalid/future dates, and unsafe or unapproved URLs', () => {
    expect(() =>
      ingestCatalogRecords([FIXTURE_MISSING_FIELDS], { referenceDate: '2026-12-27' }),
    ).toThrow(/Invalid record/);

    for (const badRecord of Object.values(FIXTURE_INVALID_DATES)) {
      expect(() =>
        ingestCatalogRecords([badRecord], { referenceDate: '2026-12-27' }),
      ).toThrow();
    }

    for (const badUrlRecord of Object.values(FIXTURE_INVALID_URLS)) {
      expect(() =>
        ingestCatalogRecords([badUrlRecord], { referenceDate: '2026-12-27' }),
      ).toThrow();
    }
  });

  it('flags stale records using configurable volatility intervals and blocks stale verified claims', () => {
    const staleEval = evaluateFreshness(FIXTURE_STALE_SOURCE, {
      referenceDate: '2026-12-27',
      reviewState: 'approved',
    });
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.canPresentAsVerifiedFact).toBe(false);

    const customLongInterval = evaluateFreshness(FIXTURE_STALE_SOURCE, {
      referenceDate: '2026-12-27',
      reviewState: 'approved',
      intervalOverrides: { repair_sla_circular: 365 },
    });
    expect(customLongInterval.isStale).toBe(false);
    expect(customLongInterval.canPresentAsVerifiedFact).toBe(true);

    const overlaid = getStreetlightCatalog({
      records: [FIXTURE_STALE_SOURCE],
      referenceDate: '2026-12-27',
      reviewMap: { [FIXTURE_STALE_SOURCE.id]: { state: 'approved', revision: 0 } },
    });
    expect(overlaid[0].slaMinutes).toBeNull();
    expect(overlaid[0].officialRequirement).toContain('Current verified claim withheld');
  });

  it('maps issues across 5 jurisdiction tiers and marks unlisted municipalities unavailable', () => {
    const chennaiMap = mapIssueToAuthorities({
      state: 'Tamil Nadu',
      issueType: 'broken_streetlight',
      ownership: 'municipal_street',
    });
    expect(chennaiMap.tiers.map((t) => t.level)).toEqual([
      'municipal',
      'institutional',
      'district',
      'state',
      'central',
    ]);
    expect(chennaiMap.recommendedPrimary).toBe('municipal');

    const highwayMap = mapIssueToAuthorities({
      state: 'Tamil Nadu',
      issueType: 'dark_stretch',
      ownership: 'highway_arterial',
    });
    expect(highwayMap.recommendedPrimary).toBe('central');

    const campusMap = mapIssueToAuthorities({
      state: 'Maharashtra',
      issueType: 'accessibility_concern',
      ownership: 'campus_or_estate',
    });
    expect(campusMap.recommendedPrimary).toBe('institutional');

    const unavailableMap = mapIssueToAuthorities(FIXTURE_UNAVAILABLE_AUTHORITY_QUERY);
    expect(unavailableMap.stateSupported).toBe(false);
    const municipalTier = unavailableMap.tiers.find((t) => t.level === 'municipal');
    expect(municipalTier.status).toBe('unavailable');
    expect(municipalTier.unavailableMessage).toContain('never file in another city');
  });

  it('performs deterministic search with ranking explanation and stable tiebreakers', () => {
    const catalog = getStreetlightCatalog({
      records: STREETLIGHT_SOURCE_CATALOG,
      referenceDate: '2026-12-27',
      reviewMap: Object.fromEntries(
        STREETLIGHT_SOURCE_CATALOG.map((r) => [r.id, { state: 'approved', revision: 0 }]),
      ),
    });

    const firstRun = searchStreetlightCatalog(catalog, {
      query: 'mh-source',
      state: 'Maharashtra',
      sortBy: 'relevance',
    });
    const secondRun = searchStreetlightCatalog(catalog, {
      query: 'mh-source',
      state: 'Maharashtra',
      sortBy: 'relevance',
    });
    expect(firstRun.items.map((r) => r.id)).toEqual(['mh-source']);
    expect(firstRun.items.map((r) => r.id)).toEqual(secondRun.items.map((r) => r.id));
    expect(firstRun.rankingExplanation).toContain('record ID > location > authority');

    const byId = searchStreetlightCatalog(catalog, { sortBy: 'id_asc' });
    const ids = byId.items.map((r) => r.id);
    expect(ids).toEqual([...ids].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it('evaluates ward timelines for repeat outages, conflicts, accessibility, and gated 24h SLA', () => {
    const entries = validateTimelineEntries(
      [
        {
          date: '2026-12-20T18:30',
          kind: 'complaint_lodged',
          category: 'broken_streetlight',
          impact: 'crossing_visibility',
          proof: 'complaint_receipt',
        },
        {
          date: '2026-12-21T18:30',
          kind: 'official_repair_record_checked',
          category: 'broken_streetlight',
          impact: 'crossing_visibility',
          proof: 'municipal_status_record',
        },
      ],
      { nowMs: Date.parse('2026-12-25T12:00Z') },
    );

    const verifiedSla = evaluateWardSiteTimeline(entries, { bmcPoleTargetVerified: true });
    expect(verifiedSla.elapsedMinutes).toBe(1440);
    expect(verifiedSla.slaStatus).toBe('reference_reached');
    expect(verifiedSla.accessibilityImpacts).toEqual(['crossing_visibility']);

    const unverifiedSla = evaluateWardSiteTimeline(entries, { bmcPoleTargetVerified: false });
    expect(unverifiedSla.slaStatus).toBe('no_verified_target');

    const withRepeat = [
      ...entries,
      {
        date: '2026-12-22T20:00',
        kind: 'outage_observed',
        category: 'dark_stretch',
        impact: 'tactile_path',
        proof: 'dated_note',
      },
    ];
    const repeatEval = evaluateWardSiteTimeline(withRepeat, { bmcPoleTargetVerified: true });
    expect(repeatEval.isRepeat).toBe(true);
    expect(repeatEval.statusCode).toBe('repeat_outage');

    const conflictEval = evaluateWardSiteTimeline([
      ...entries,
      {
        date: '2026-12-21T18:30',
        kind: 'outage_observed',
        category: 'broken_streetlight',
        impact: 'none',
        proof: 'dated_note',
      },
    ]);
    expect(conflictEval.hasConflict).toBe(true);
    expect(conflictEval.statusCode).toBe('conflict');
  });

  it('migrates v1 drafts to v2 and safely supports rollback for TN/MH drafts', () => {
    const v2 = migrateDraftV1ToV2(FIXTURE_DRAFT_V1);
    expect(v2.version).toBe(2);
    expect(v2.state).toBe('Maharashtra');
    expect(v2.ward).toBe('K-WEST');
    expect(v2.entries).toHaveLength(2);

    const rolledBack = rollbackDraftV2ToV1(v2);
    expect(rolledBack.version).toBe(1);
    expect(rolledBack.area).toBe('MH');
    expect(rolledBack.entries).toHaveLength(2);

    expect(() =>
      rollbackDraftV2ToV1({ ...v2, state: 'Karnataka' }),
    ).toThrow(/Rollback to v1 only supports TN\/MH/);
  });

  it('scans PII inputs, generates structured summaries, and validates appeals & diffs', () => {
    for (const piiText of Object.values(FIXTURE_PII_TEXTS)) {
      expect(scanSensitiveInput(piiText).clean).toBe(false);
    }
    expect(validateWardCode('WARD-12')).toBe(true);
    expect(validateWardCode('9876543210')).toBe(false);

    const v2 = migrateDraftV1ToV2(FIXTURE_DRAFT_V1);
    const catalog = getStreetlightCatalog({ records: STREETLIGHT_SOURCE_CATALOG, referenceDate: '2026-12-27' });
    const summary = generateStructuredSummary({
      draft: v2,
      officialRecords: catalog.filter((r) => r.id.startsWith('mh-')),
      generatedDate: '2026-12-27',
    });
    expect(summary).toContain('OFFICIAL SOURCES & FRESHNESS CONTEXT');
    expect(summary).toContain('mh-source');

    const badAppeal = validateCorrectionOrAppealPayload(
      {
        recordId: 'mh-source',
        reason: 'classification_dispute',
        target: 'repeat_outage_flag',
        details: 'short',
      },
      STREETLIGHT_SOURCE_CATALOG,
    );
    expect(badAppeal.valid).toBe(false);

    const goodAppeal = validateCorrectionOrAppealPayload(
      {
        recordId: 'mh-source',
        reason: 'classification_dispute',
        target: 'repeat_outage_flag',
        details: 'The light stayed working on the adjacent feeder; wrong pole logged.',
        expectedRevision: 0,
      },
      STREETLIGHT_SOURCE_CATALOG,
    );
    expect(goodAppeal.valid).toBe(true);

    const transition = validateReviewTransition(
      {
        recordId: 'mh-source',
        action: 'approve',
        reason: 'Confirmed with official BMC document.',
        expectedRevision: 0,
      },
      { state: 'pending', revision: 0 },
      STREETLIGHT_SOURCE_CATALOG.find((r) => r.id === 'mh-source'),
    );
    expect(transition.valid).toBe(true);
    expect(transition.nextState).toBe('approved');

    const diff = computeFieldDiff({ state: 'pending', revision: 0 }, { state: 'approved', revision: 1 });
    expect(diff).toEqual([
      { field: 'state', before: 'pending', after: 'approved' },
      { field: 'revision', before: 0, after: 1 },
    ]);
  });
});

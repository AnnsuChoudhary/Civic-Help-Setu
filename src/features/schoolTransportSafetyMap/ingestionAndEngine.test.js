import { describe, expect, it } from 'vitest';
import { createInitialTransportDataset } from './catalog.js';
import {
  adaptFlatTransportExtract,
  createPublicSubmission,
  detectRouteDocumentConflicts,
  evaluateDocumentHealth,
  ingestRecordsBatch,
  transitionModerationItem,
  validateRecordLinkage,
} from './ingestion.js';
import { ROLES } from './privacy.js';
import {
  buildLowBandwidthDigest,
  buildRouteCoordinationGraphs,
  exportPublicDirectoryCsv,
  exportPublicDirectoryJson,
  filterRouteGraphs,
} from './routeEngine.js';
import { DATA_LAYERS, DOCUMENT_KINDS, HEALTH_STATES } from './schemas.js';

describe('ingestion, record linkage, deduplication & source-health (#5608)', () => {
  it('validates record linkage across authority, location, route, and stop references', () => {
    const dataset = createInitialTransportDataset();
    const badDoc = {
      ...dataset.documents[0],
      authorityId: 'auth-ka-bmtc-dsel', // Karnataka authority linked to Delhi location/route
      stopIds: ['stop-ka-01'],
    };
    const errors = validateRecordLinkage(badDoc, dataset);
    expect(errors.some((e) => e.includes('Jurisdiction boundary mismatch'))).toBe(true);
    expect(errors.some((e) => e.includes('belongs to authority'))).toBe(true);
    expect(errors.some((e) => e.includes('not linked to route'))).toBe(true);
  });

  it('deduplicates identical hashes, archives superseded versions, and quarantines collisions & student PII', () => {
    const dataset = createInitialTransportDataset();
    const identicalDup = dataset.documents.find((d) => d.id === 'doc-ka-charter-v1');
    const v3Charter = {
      ...dataset.documents.find((d) => d.id === 'doc-dl-charter-v2'),
      id: 'doc-dl-charter-v3',
      version: 3,
      referenceNumber: 'DTC/SCH/2026/104-v3',
      title: 'DTC School Special DL-SCH-104 Spring Extension Charter',
      provenance: {
        ...dataset.documents.find((d) => d.id === 'doc-dl-charter-v2').provenance,
        referenceNumber: 'DTC/SCH/2026/104-v3',
        lastVerifiedDate: '2026-12-28',
        retrievedAt: '2026-12-28T06:00:00Z',
        checksum: '',
      },
    };
    const versionCollision = {
      ...dataset.documents.find((d) => d.id === 'doc-ka-charter-v1'),
      title: 'Mutated payload reusing version 1',
    };
    const studentPiiDoc = {
      id: 'doc-bad-student-loc',
      seriesId: 'series-bad-student',
      routeId: 'route-ka-blr-02',
      authorityId: 'auth-ka-bmtc-dsel',
      locationId: 'loc-ka-blr-malleshwaram',
      documentKind: DOCUMENT_KINDS.ROUTE_CHARTER,
      title: 'Student residential stop sheet',
      referenceNumber: 'BAD/99',
      version: 1,
      status: 'active_verified',
      studentCoordinates: '12.9716, 77.5946',
      effectivePeriod: { effectiveFrom: '2026-12-01', effectiveTo: null },
      provenance: {
        sourceName: 'Karnataka Transport',
        sourceUrl: 'https://transport.karnataka.gov.in/',
        referenceNumber: 'BAD/99',
        publishedAt: '2026-12-01',
        retrievedAt: '2026-12-20T09:00:00Z',
        lastVerifiedDate: '2026-12-20',
        retrievalStatus: 'verified',
      },
    };

    const { dataset: next, report } = ingestRecordsBatch(
      dataset,
      { documents: [identicalDup, v3Charter, versionCollision, studentPiiDoc] },
      { role: ROLES.EDITOR, referenceDate: '2026-12-28' },
    );

    expect(report.duplicatesSkipped).toHaveLength(1);
    expect(report.supersededDocuments).toHaveLength(1);
    expect(report.acceptedDocuments).toHaveLength(1);
    expect(report.quarantinedConflicts).toHaveLength(1);
    expect(report.quarantinedSensitive).toHaveLength(1);

    const newV3 = next.documents.find((d) => d.id === 'doc-dl-charter-v3');
    expect(newV3.archivedHistory.length).toBeGreaterThanOrEqual(2);
    expect(newV3.provenance.previousChecksum).toBeTruthy();

    // Adapt flat CSV/portal row without inventing fields
    const adapted = adaptFlatTransportExtract({
      id: 'doc-ka-new-disruption',
      route_id: 'route-ka-blr-02',
      authority_id: 'auth-ka-bmtc-dsel',
      location_id: 'loc-ka-blr-malleshwaram',
      kind: DOCUMENT_KINDS.DISRUPTION_NOTICE,
      title: 'Yeshwanthpur Flyover Maintenance Diversion',
      issuer: 'BMTC Control Room',
      ref_no: 'BMTC/2026/DIV-09',
      published_date: '26/12/2026',
      last_verified_date: '27/12/2026',
      source_url: 'https://transport.karnataka.gov.in/',
      status: 'active_disruption',
    });
    expect(adapted.record.provenance.publishedAt).toBe('2026-12-26');
    expect(adapted.record.provenance.lastVerifiedDate).toBe('2026-12-27');
  });

  it('classifies healthy, review_due_soon, stale, conflicting, unavailable, and missing provenance states', () => {
    const dataset = createInitialTransportDataset();
    const dlDoc = dataset.documents.find((d) => d.id === 'doc-dl-disruption-v1');
    const tnDoc = dataset.documents.find((d) => d.id === 'doc-tn-charter-v1');
    const upCharter = dataset.documents.find((d) => d.id === 'doc-up-charter-v1');
    const upUnavailable = dataset.documents.find((d) => d.id === 'doc-up-safety-unavailable');
    const mhDocs = dataset.documents.filter((d) => d.routeId === 'route-mh-pune-03');

    expect(evaluateDocumentHealth(dlDoc, { referenceDate: '2026-12-28' }).state).toBe(HEALTH_STATES.HEALTHY);
    expect(evaluateDocumentHealth(upCharter, { referenceDate: '2026-12-28' }).state).toBe(
      HEALTH_STATES.REVIEW_DUE_SOON,
    );
    expect(evaluateDocumentHealth(tnDoc, { referenceDate: '2026-12-28' }).state).toBe(HEALTH_STATES.STALE);
    expect(evaluateDocumentHealth(upUnavailable, { referenceDate: '2026-12-28' }).state).toBe(
      HEALTH_STATES.UNAVAILABLE,
    );
    expect(
      evaluateDocumentHealth({ ...dlDoc, provenance: { ...dlDoc.provenance, sourceUrl: '' } }).state,
    ).toBe(HEALTH_STATES.MISSING_PROVENANCE);

    const conflicts = detectRouteDocumentConflicts(mhDocs);
    expect(conflicts.length).toBe(2);
  });
});

describe('routeEngine layers, timelines, filters, moderation & exports (#5608)', () => {
  it('separates official, derived, and public submissions; withholds derived reliability on conflict/missing data', () => {
    const dataset = createInitialTransportDataset();
    const subResult = createPublicSubmission(
      {
        routeId: 'route-ka-blr-02',
        category: 'accessibility_barrier',
        note: 'Gate ramp kerb slightly blocked; Parent: Meera phone 9876543210.',
        submittedAt: '2026-12-28',
      },
      dataset.publicSubmissions,
      '2026-12-28',
    );
    expect(subResult.submission.dataLayer).toBe(DATA_LAYERS.PUBLIC_SUBMISSION);
    expect(subResult.submission.verifiedOfficial).toBe(false);
    expect(subResult.moderationItem.status).toBe('held_sensitive');
    expect(subResult.submission.note).not.toContain('9876543210');

    // Moderation boundary: sensitive hold cannot advance straight to verified_for_update
    const blocked = transitionModerationItem([subResult.moderationItem], subResult.moderationItem.id, 'verified_for_update', {
      role: ROLES.EDITOR,
    });
    expect(blocked.error).toMatch(/Sensitive record/);

    const enriched = {
      ...dataset,
      publicSubmissions: [subResult.submission],
    };
    const { routes } = buildRouteCoordinationGraphs(enriched, '2026-12-28');

    const kaRoute = routes.find((r) => r.id === 'route-ka-blr-02');
    expect(kaRoute.derivedReliability.dataLayer).toBe(DATA_LAYERS.DERIVED);
    expect(kaRoute.derivedReliability.isOfficialFact).toBe(false);
    expect(kaRoute.derivedReliability.displayAllowed).toBe(true);
    expect(kaRoute.derivedReliability.accessibilityCoveragePct).toBe(100);

    const mhRoute = routes.find((r) => r.id === 'route-mh-pune-03');
    expect(mhRoute.derivedReliability.displayAllowed).toBe(false);
    expect(mhRoute.derivedReliability.reliabilityLabel).toContain('WITHHELD');

    const dlRoute = routes.find((r) => r.id === 'route-dl-narela-01');
    expect(dlRoute.disruptionNotices[0].issuer).toContain('Delhi Transport Corporation');
    expect(dlRoute.disruptionNotices[0].issuedAt).toBe('2026-12-27T06:45:00+05:30');
    expect(dlRoute.timelineEvents.length).toBeGreaterThanOrEqual(4);
    expect(dlRoute.materialClaims.every((c) => Boolean(c.sourceUrl && c.lastVerifiedDate))).toBe(true);

    const filtered = filterRouteGraphs(routes, {
      state: 'Delhi',
      accessibilityFeature: 'tactile_paving',
    });
    expect(filtered.map((r) => r.id)).toEqual(['route-dl-narela-01']);

    const digest = buildLowBandwidthDigest(filtered, '2026-12-28');
    expect(digest).toContain('DL-SCH-104');
    expect(digest).toContain('No student-level location data collected');

    const jsonDefault = JSON.parse(
      exportPublicDirectoryJson(routes, enriched.publicSubmissions, { referenceDate: '2026-12-28' }),
    );
    expect(jsonDefault.nonCertificationDisclaimer).toMatch(/no automatic approval/i);
    expect(jsonDefault.studentPrivacyDisclaimer).toContain('Zero Student-Level Location Policy');
    expect(jsonDefault.unverifiedPublicSubmissions).toBeUndefined();
    expect(jsonDefault.routes[0].sourceReferences.length).toBeGreaterThan(0);

    const csv = exportPublicDirectoryCsv(routes, '2026-12-28');
    expect(csv).toContain('https://transport.delhi.gov.in/');
    expect(csv).toContain('WITHHELD');
  });
});

import { describe, expect, it } from 'vitest';
import { createInitialRetrofitDataset } from './catalog.js';
import {
  buildLowBandwidthBrief,
  buildProjectEvidenceGraphs,
  exportPublicDisclosuresCsv,
  exportPublicDisclosuresJson,
  filterProjectGraphs,
  toKwh,
} from './disclosureEngine.js';
import {
  adaptFlatPortalExtract,
  assessDocumentHealth,
  createPublicSubmission,
  detectDuplicateLocations,
  ingestRecordsBatch,
  transitionModerationItem,
} from './ingestion.js';
import { PERMISSIONS, ROLES } from './privacy.js';
import { DOCUMENT_KINDS, HEALTH_STATES, OUT_OF_SCOPE_NOTICE } from './schemas.js';

describe('ingestion, deduplication, linkage, and source health (#5607)', () => {
  it('deduplicates identical checksums, archives version updates, and quarantines same-version conflicts', () => {
    const base = createInitialRetrofitDataset();
    const existingGrant = base.documents.find((d) => d.id === 'doc-mh-grant-v1');

    // 1. Exact duplicate skipped idempotently
    const dupResult = ingestRecordsBatch(base, { documents: [existingGrant] }, { role: ROLES.EDITOR });
    expect(dupResult.report.duplicatesSkipped).toHaveLength(1);
    expect(dupResult.report.acceptedDocuments).toHaveLength(0);

    // 2. Version bump archives prior version and preserves previousChecksum
    const v2Grant = {
      ...existingGrant,
      id: 'doc-mh-grant-v2',
      version: 2,
      previousVersion: 1,
      sanctionedAmountInr: 15200000,
      provenance: {
        ...existingGrant.provenance,
        referenceNumber: 'GR/PWD-ENE/2026/0419-R1',
        lastVerifiedDate: '2026-12-27',
        retrievedAt: '2026-12-27T09:00:00Z',
        checksum: '',
      },
    };
    const bumpResult = ingestRecordsBatch(base, { documents: [v2Grant] }, { role: ROLES.EDITOR });
    expect(bumpResult.report.archivedReplacements).toHaveLength(1);
    const updatedGrant = bumpResult.dataset.documents.find((d) => d.id === 'doc-mh-grant-v2');
    expect(updatedGrant.archivedHistory).toHaveLength(1);
    expect(updatedGrant.archivedHistory[0].id).toBe('doc-mh-grant-v1');
    expect(updatedGrant.provenance.previousChecksum).toBe(existingGrant.provenance.checksum);

    // 3. Conflicting payload at same version quarantines without overwriting
    const conflictAudit = {
      ...base.documents.find((d) => d.id === 'doc-mh-audit-v2'),
      baselineConsumption: 2450,
    };
    const conflictResult = ingestRecordsBatch(base, { documents: [conflictAudit] }, { role: ROLES.EDITOR });
    expect(conflictResult.report.quarantinedConflicts).toHaveLength(1);
    expect(
      conflictResult.dataset.documents.find((d) => d.id === 'doc-mh-audit-v2').baselineConsumption,
    ).toBe(1920);
    expect(conflictResult.dataset.moderationQueue.some((m) => m.status === 'conflict_unresolved')).toBe(true);
  });

  it('rejects unauthorized ingestion and quarantines sensitive PII documents', () => {
    const base = createInitialRetrofitDataset();
    expect(() =>
      ingestRecordsBatch(base, { documents: [] }, { role: ROLES.PUBLIC_VIEWER }),
    ).toThrow(/Permission denied/);

    const piiDoc = {
      id: 'doc-ka-pii-1',
      seriesId: 'doc-ka-pii',
      projectId: 'proj-ka-blr-sec',
      authorityId: 'auth-ka-kredl',
      locationId: 'loc-ka-blr-sec',
      documentKind: DOCUMENT_KINDS.ENERGY_AUDIT,
      title: 'Audit by officer@example.org',
      referenceNumber: 'KREDL/PII/1',
      version: 1,
      previousVersion: null,
      status: 'draft_disclosure',
      effectivePeriod: { effectiveFrom: '2026-12-01', effectiveTo: null },
      phone: '9876543210',
      provenance: {
        sourceName: 'KREDL',
        sourceUrl: 'https://kredl.karnataka.gov.in/',
        referenceNumber: 'KREDL/PII/1',
        publishedAt: '2026-12-01',
        retrievedAt: '2026-12-10T00:00:00Z',
        lastVerifiedDate: '2026-12-10',
        retrievalStatus: 'verified',
      },
    };
    const res = ingestRecordsBatch(base, { documents: [piiDoc] }, { role: ROLES.EDITOR });
    expect(res.report.quarantinedSensitive).toHaveLength(1);
    expect(res.dataset.moderationQueue.some((m) => m.status === 'held_sensitive')).toBe(true);
  });

  it('adapts flat portal extracts with DD/MM/YYYY dates and detects duplicate buildings', () => {
    const adapted = adaptFlatPortalExtract({
      id: 'doc-ka-perf-v1',
      seriesId: 'doc-ka-perf',
      projectId: 'proj-ka-blr-sec',
      authorityId: 'auth-ka-kredl',
      locationId: 'loc-ka-blr-sec',
      documentKind: DOCUMENT_KINDS.PERFORMANCE_REPORT,
      title: 'Bengaluru Secretariat M&V Report',
      ref_no: 'KREDL/MV/2026/01',
      published_date: '26/12/2026',
      retrieved_at: '2026-12-27T10:00:00Z',
      last_verified_date: '27/12/2026',
      source_name: 'KREDL Portal',
      source_url: 'https://kredl.karnataka.gov.in/',
      period_from: '01/12/2025',
      period_to: '30/11/2026',
      completeness: 'complete',
      measured_consumption: 900000,
      energy_unit: 'kwh',
      methodology: 'ami_scada',
    });
    expect(adapted.record.provenance.publishedAt).toBe('2026-12-26');
    expect(adapted.record.measurementPeriod.days).toBe(365);

    const dupLocations = detectDuplicateLocations([
      { id: 'loc-a', buildingCode: 'MH-01', buildingName: 'Hospital', district: 'Pune', state: 'Maharashtra' },
      { id: 'loc-b', buildingCode: 'MH-01', buildingName: 'Hospital Annex', district: 'Pune', state: 'Maharashtra' },
    ]);
    expect(dupLocations).toHaveLength(1);
  });

  it('marks stale (>90d), review_due_soon (61-90d), unavailable, conflicting, and missing provenance states', () => {
    const base = createInitialRetrofitDataset();
    const tnPerf = base.documents.find((d) => d.id === 'doc-tn-perf-v1');
    expect(assessDocumentHealth(tnPerf, [], '2026-12-28').state).toBe(HEALTH_STATES.STALE);
    expect(assessDocumentHealth(tnPerf, [], '2026-08-01').state).toBe(HEALTH_STATES.REVIEW_DUE_SOON);
    expect(assessDocumentHealth(tnPerf, [], '2026-06-01').state).toBe(HEALTH_STATES.HEALTHY);

    const upGrant = base.documents.find((d) => d.id === 'doc-up-grant-v1');
    expect(assessDocumentHealth(upGrant, [], '2026-12-28').state).toBe(HEALTH_STATES.UNAVAILABLE);

    const upPerf = base.documents.find((d) => d.id === 'doc-up-perf-v1');
    expect(assessDocumentHealth(upPerf, base.conflicts, '2026-12-28').state).toBe(HEALTH_STATES.CONFLICTING);

    const missingProv = { ...tnPerf, provenance: { ...tnPerf.provenance, sourceUrl: '' } };
    expect(assessDocumentHealth(missingProv, [], '2026-12-28').state).toBe(HEALTH_STATES.MISSING_PROVENANCE);
  });
});

describe('savings guard, separation of layers, moderation & public exports (#5607)', () => {
  it('converts compatible units accurately and computes verified measured savings only when baseline, period, and methodology pass', () => {
    expect(toKwh(10, 'mwh')).toBe(10000);
    expect(toKwh(3.6, 'gj')).toBe(1000);
    expect(toKwh(100, 'kwh_per_sqm', 500)).toBe(50000);
    expect(toKwh(100, 'kwh_per_sqm', null)).toBeNull();

    const base = createInitialRetrofitDataset();
    const { projects } = buildProjectEvidenceGraphs(base, '2026-12-28');

    // Pune Hospital: complete 5-stage chain, IPMVP methodology, 365-day complete period
    const pune = projects.find((p) => p.id === 'proj-mh-pune-hosp');
    expect(pune.derivedIndicators.linkedStageCount).toBe(5);
    expect(pune.projectedSavings.value).toBe(403.2);
    expect(pune.projectedSavings.dataLayer).toBe('official');
    expect(pune.measuredSavings.displayAllowed).toBe(true);
    expect(pune.measuredSavings.dataLayer).toBe('derived');
    expect(pune.measuredSavings.savedKwh).toBe(364800);
    expect(pune.measuredSavings.savedPct).toBe(19);
    expect(pune.materialClaims.every((c) => Boolean(c.sourceUrl && c.lastVerifiedDate))).toBe(true);

    // Bengaluru: projected savings visible, measured savings withheld (no performance report)
    const blr = projects.find((p) => p.id === 'proj-ka-blr-sec');
    expect(blr.projectedSavings.available).toBe(true);
    expect(blr.measuredSavings.displayAllowed).toBe(false);
    expect(blr.measuredSavings.status).toBe('no_report');

    // Chennai: stale >90d visibly flagged
    const chn = projects.find((p) => p.id === 'proj-tn-chn-eng');
    expect(chn.overallHealth).toBe(HEALTH_STATES.STALE);
    expect(chn.measuredSavings.isStale).toBe(true);

    // Lucknow: active conflict withholds derived savings
    const lko = projects.find((p) => p.id === 'proj-up-lko-court');
    expect(lko.measuredSavings.displayAllowed).toBe(false);
    expect(lko.measuredSavings.status).toBe('withheld_conflict');

    // Cuttack: missing baseline & partial 180d estimated period withholds measured savings
    const ctc = projects.find((p) => p.id === 'proj-od-ctc-office');
    expect(ctc.measuredSavings.displayAllowed).toBe(false);
    expect(ctc.measuredSavings.status).toBe('withheld_incomplete');
    expect(ctc.measuredSavings.withheldReasons.join(' ')).toMatch(/Baseline consumption|180 days|estimated/);
  });

  it('isolates public submissions, holds sensitive notes, and enforces moderation permissions', () => {
    const base = createInitialRetrofitDataset();
    const res = createPublicSubmission(
      {
        projectId: 'proj-ka-blr-sec',
        locationId: 'loc-ka-blr-sec',
        category: 'meter_discrepancy',
        note: 'Meter display photographed; contact officer@example.org 9876543210',
        submittedAt: '2026-12-26',
      },
      { existingSubmissions: base.publicSubmissions },
    );
    expect(res.submission.dataLayer).toBe('public_submission');
    expect(res.submission.verifiedOfficial).toBe(false);
    expect(res.submission.sensitiveDetected).toBe(true);
    expect(res.submission.note).not.toContain('9876543210');
    expect(res.moderationItem.status).toBe('held_sensitive');

    const queue = [...base.moderationQueue, res.moderationItem];
    expect(
      transitionModerationItem(queue, res.moderationItem.id, 'under_review', {
        role: ROLES.PUBLIC_VIEWER,
      }).error,
    ).toMatch(/Permission denied/);

    // Cannot verify directly while sensitive
    expect(
      transitionModerationItem(queue, res.moderationItem.id, 'verified_for_update', {
        role: ROLES.EDITOR,
      }).error,
    ).toMatch(/Sensitive record|invalid state/);

    // Reviewer moves to under_review after confirming redaction, then editor verifies
    const step1 = transitionModerationItem(queue, res.moderationItem.id, 'under_review', {
      role: ROLES.REVIEWER,
      redactionConfirmed: true,
    });
    expect(step1.item.status).toBe('under_review');
    const step2 = transitionModerationItem(step1.queue, res.moderationItem.id, 'verified_for_update', {
      role: ROLES.EDITOR,
    });
    expect(step2.item.status).toBe('verified_for_update');
  });

  it('filters deterministically and produces low-bandwidth briefs and public exports with disclaimers', () => {
    const base = createInitialRetrofitDataset();
    const { projects } = buildProjectEvidenceGraphs(base, '2026-12-28');

    expect(filterProjectGraphs(projects, { state: 'Maharashtra' })).toHaveLength(1);
    expect(filterProjectGraphs(projects, { healthState: HEALTH_STATES.STALE })).toHaveLength(1);
    expect(filterProjectGraphs(projects, { savingsState: 'withheld_conflict' })).toHaveLength(1);

    const brief = buildLowBandwidthBrief(projects, '2026-12-28');
    expect(brief).toContain(OUT_OF_SCOPE_NOTICE);
    expect(brief).toContain('WITHHELD');
    expect(brief).toContain('https://beeindia.gov.in/');

    const json = JSON.parse(exportPublicDisclosuresJson(projects));
    expect(json.disclaimer).toBe(OUT_OF_SCOPE_NOTICE);
    expect(json.publicSubmissionIncluded).toBe(false);
    expect(json.projects[0].projectedSavings.source.sourceUrl).toBeTruthy();

    expect(() =>
      exportPublicDisclosuresJson(projects, { includePublicSubmissions: true, role: ROLES.PUBLIC_VIEWER }),
    ).toThrow(new RegExp(PERMISSIONS.EXPORT_AUDIT_BUNDLE));

    const csv = exportPublicDisclosuresCsv(projects);
    expect(csv).toContain(OUT_OF_SCOPE_NOTICE);
    expect(csv).toContain('WITHHELD');
    expect(csv).toContain('https://beeindia.gov.in/');
  });
});

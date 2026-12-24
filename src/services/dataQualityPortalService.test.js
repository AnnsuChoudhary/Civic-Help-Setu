import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  DEFAULT_RULE_CONFIG,
  FINDING_CLASSIFICATIONS,
  FORBIDDEN_ACCUSATORY_TERMS,
  NON_MODIFICATION_NOTICE,
  SEED_DATASETS,
  SOURCE_REVIEW_STATES,
  appendImmutableDatasetVersion,
  compareDatasetVersions,
  createDataQualityGovernanceEngine,
  enforceNeutralLanguage,
  exportCorrectionEvidenceBundle,
  exportValidationReport,
  hasForbiddenDataQualityPII,
  migrateDataQualityPortalState,
  rollbackDataQualityPortalState,
  runValidationChecks,
  searchAndFilterDatasets,
  validateCorrectionPreparation,
  validateDatasetRegistration,
  validateSourcePortalUrl,
  verifyVersionIntegrity,
} from './dataQualityPortalService';
import { setCurrentActor } from './accessControl';
import {
  ANOMALY_ONLY_DATASET,
  PII_INFECTED_CORRECTION_PAYLOAD,
  VALID_CORRECTION_PREPARATION,
  VALID_DATASET_REGISTRATION,
  buildUnsafeProtocolTestUrl,
} from '../data/__fixtures__/dataQualityPortalFixtures';

describe('dataQualityPortalService (#4906)', () => {
  beforeEach(() => {
    setCurrentActor(null);
  });

  afterEach(() => {
    setCurrentActor(null);
  });

  it('registers dataset provenance cleanly and preserves read-only immutable initial snapshot', () => {
    const res = validateDatasetRegistration(VALID_DATASET_REGISTRATION);
    expect(res.ok).toBe(true);
    expect(res.dataset.owner).toBe(VALID_DATASET_REGISTRATION.owner);
    expect(res.dataset.publicationFrequency).toBe('quarterly');
    expect(res.dataset.licence).toBe('GODL-India');
    expect(res.dataset.sourceUrl).toBe(VALID_DATASET_REGISTRATION.sourceUrl);
    expect(res.dataset.readOnlySource).toBe(true);
    expect(res.dataset.versions).toHaveLength(1);

    const ver = res.dataset.versions[0];
    expect(ver.immutable).toBe(true);
    expect(ver.contentChecksum).toMatch(/^[a-f0-9]{64}$/);
    expect(ver.metadataChecksum).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyVersionIntegrity(ver).valid).toBe(true);
  });

  it('rejects insecure URLs, URL shorteners, raw IPs, future retrieval dates, and PII in registration', () => {
    expect(validateSourcePortalUrl('http://data.gov.in/test').valid).toBe(false);
    expect(validateSourcePortalUrl('https://bit.ly/abc123').valid).toBe(false);
    expect(validateSourcePortalUrl('https://127.0.0.1/data').valid).toBe(false);
    expect(validateSourcePortalUrl(buildUnsafeProtocolTestUrl()).valid).toBe(false);

    const piiReg = validateDatasetRegistration({
      ...VALID_DATASET_REGISTRATION,
      owner: 'Custodian 9876543210 test@example.in',
    });
    expect(piiReg.ok).toBe(false);

    const futureReg = validateDatasetRegistration({
      ...VALID_DATASET_REGISTRATION,
      retrievedAt: '2028-01-01',
    });
    expect(futureReg.ok).toBe(false);
  });

  it('enforces immutable version history and blocks overwriting existing version checksums', () => {
    const base = validateDatasetRegistration(VALID_DATASET_REGISTRATION).dataset;
    expect(() =>
      appendImmutableDatasetVersion(base, {
        versionLabel: 'v1.0.0',
        rows: VALID_DATASET_REGISTRATION.rows,
      })
    ).toThrow(/Immutable version violation/);

    const appended = appendImmutableDatasetVersion(base, {
      versionLabel: 'v1.1.0',
      changeSummary: 'Added DEP-1004.',
      rows: [
        ...VALID_DATASET_REGISTRATION.rows,
        { depot_code: 'DEP-1004', state_code: '27', low_floor_buses: 61 },
      ],
    });
    expect(appended.dataset.versions).toHaveLength(2);
    expect(appended.dataset.versions[0].contentChecksum).toBe(base.versions[0].contentChecksum);
    expect(appended.version.parentVersionId).toBe(base.versions[0].versionId);
    expect(verifyVersionIntegrity(appended.version).valid).toBe(true);

    // Tampered copy fails checksum verification
    const tampered = {
      ...appended.version,
      rows: [{ depot_code: 'DEP-9999', state_code: '27', low_floor_buses: 999 }],
    };
    expect(verifyVersionIntegrity(tampered).valid).toBe(false);
  });

  it('runs deterministic, reproducible checks for missingness, duplicate keys, invalid ranges/geo codes, and drift', () => {
    const lgdDataset = SEED_DATASETS.find((d) => d.id === 'ds-lgd-local-body-codes');
    const run1 = runValidationChecks(
      lgdDataset,
      'ds-lgd-local-body-codes@v1.2.0',
      DEFAULT_RULE_CONFIG,
      'ds-lgd-local-body-codes@v1.1.0'
    );
    const run2 = runValidationChecks(
      lgdDataset,
      'ds-lgd-local-body-codes@v1.2.0',
      DEFAULT_RULE_CONFIG,
      'ds-lgd-local-body-codes@v1.1.0'
    );

    expect(run1.reproducibilityToken).toBe(run2.reproducibilityToken);
    expect(run1.findings).toEqual(run2.findings);
    expect(run1.datasetProvenance.sourceUrl).toBe(lgdDataset.sourceUrl);
    expect(run1.datasetProvenance.licence).toBe('GODL-India');
    expect(run1.datasetProvenance.retrievedAt).toBe('2026-12-20');

    const ruleIds = run1.confirmedErrors.map((f) => f.ruleId);
    expect(ruleIds).toContain('DQ-MISS-001'); // blank local_body_name
    expect(ruleIds).toContain('DQ-DUP-001'); // duplicate LGD-27002
    expect(ruleIds).toContain('DQ-GEO-001'); // state_code 99 outside 01-38

    // Configurable missingness threshold changes result predictably
    const relaxed = runValidationChecks(
      lgdDataset,
      'ds-lgd-local-body-codes@v1.2.0',
      { maxMissingRatio: 0.5 },
      'ds-lgd-local-body-codes@v1.1.0'
    );
    expect(relaxed.confirmedErrors.map((f) => f.ruleId)).not.toContain('DQ-MISS-001');
  });

  it('strictly separates statistical anomalies from confirmed source errors and never labels fraud/misconduct', () => {
    const reg = validateDatasetRegistration({
      ...ANOMALY_ONLY_DATASET,
      versionLabel: 'v1',
      retrievedAt: '2026-11-01',
      rows: ANOMALY_ONLY_DATASET.rowsV1,
    });
    const withV2 = appendImmutableDatasetVersion(reg.dataset, {
      versionLabel: 'v2',
      retrievedAt: '2026-12-20',
      rows: ANOMALY_ONLY_DATASET.rowsV2,
    });

    const report = runValidationChecks(
      withV2.dataset,
      withV2.version.versionId,
      DEFAULT_RULE_CONFIG,
      reg.dataset.versions[0].versionId
    );

    expect(report.confirmedErrors).toHaveLength(0);
    expect(report.statisticalAnomalies.length).toBeGreaterThan(0);
    expect(report.statisticalAnomalies[0].classification).toBe(
      FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY
    );
    expect(report.statisticalAnomalies[0].fraudOrMisconductImplied).toBe(false);

    const serialized = JSON.stringify(report).toLowerCase();
    for (const term of ['fraudulent', 'embezzlement', 'scam', 'bribery', 'kickback']) {
      expect(serialized).not.toContain(term);
    }

    const neutralized = enforceNeutralLanguage('Possible fraud and misconduct detected in ward spike');
    for (const bad of FORBIDDEN_ACCUSATORY_TERMS) {
      expect(neutralized.toLowerCase()).not.toContain(bad);
    }
  });

  it('compares dataset versions without modifying source rows and detects schema/volume/geo drift', () => {
    const waterDs = SEED_DATASETS.find((d) => d.id === 'ds-municipal-water-quality-samples');
    const beforeChecksum = waterDs.versions[1].contentChecksum;

    const cmp = compareDatasetVersions(
      waterDs,
      'ds-municipal-water-quality-samples@v1.0',
      'ds-municipal-water-quality-samples@v2.0'
    );
    expect(cmp.schemaDiff.changed).toBe(true);
    expect(cmp.schemaDiff.addedColumns).toContain('ph_reading');
    expect(cmp.schemaDiff.removedColumns).toContain('ph_level');
    expect(cmp.checksumChanged).toBe(true);
    expect(cmp.nonModificationNotice).toBe(NON_MODIFICATION_NOTICE.body);

    // Source rows unchanged
    expect(waterDs.versions[1].contentChecksum).toBe(beforeChecksum);
    expect(verifyVersionIntegrity(waterDs.versions[1]).valid).toBe(true);
  });

  it('validates correction requests, rejects PII, and exports validation reports & evidence bundles', () => {
    expect(hasForbiddenDataQualityPII(PII_INFECTED_CORRECTION_PAYLOAD)).toBe(true);
    const piiCheck = validateCorrectionPreparation(PII_INFECTED_CORRECTION_PAYLOAD);
    expect(piiCheck.ok).toBe(false);

    const validCheck = validateCorrectionPreparation(VALID_CORRECTION_PREPARATION);
    expect(validCheck.ok).toBe(true);
    expect(validCheck.normalized.publishingAuthority).toContain('Local Government Directory');

    const lgdDataset = SEED_DATASETS[0];
    const report = runValidationChecks(
      lgdDataset,
      'ds-lgd-local-body-codes@v1.2.0',
      DEFAULT_RULE_CONFIG,
      'ds-lgd-local-body-codes@v1.1.0'
    );
    const comparison = compareDatasetVersions(
      lgdDataset,
      'ds-lgd-local-body-codes@v1.1.0',
      'ds-lgd-local-body-codes@v1.2.0'
    );

    const jsonReport = exportValidationReport(report, 'json');
    const mdReport = exportValidationReport(report, 'md');
    const csvReport = exportValidationReport(report, 'csv');
    expect(JSON.parse(jsonReport.content).reproducibilityToken).toBe(report.reproducibilityToken);
    expect(mdReport.content).toContain(lgdDataset.sourceUrl);
    expect(csvReport.content).toContain('DQ-GEO-001');

    const bundleJson = exportCorrectionEvidenceBundle({
      prepared: validCheck.normalized,
      validationReport: report,
      versionComparison: comparison,
      format: 'json',
    });
    const parsedBundle = JSON.parse(bundleJson.content);
    expect(parsedBundle.officialSubmissionStatus).toBe('PREPARED_NOT_SUBMITTED_TO_AUTHORITY');
    expect(parsedBundle.addressedTo.publishingAuthority).toContain('Local Government Directory');
    expect(parsedBundle.datasetProvenance.contentChecksum).toBe(report.datasetProvenance.contentChecksum);

    const bundleMd = exportCorrectionEvidenceBundle({
      prepared: validCheck.normalized,
      validationReport: report,
      versionComparison: comparison,
      format: 'md',
    });
    expect(bundleMd.content).toContain('Correction Evidence Bundle');
    expect(bundleMd.content).toContain('Version Lineage Comparison');
  });

  it('filters datasets, enforces RBAC governance with hash-chained audit, and migrates/rolls back state', () => {
    const unknownLicenceMatches = searchAndFilterDatasets(SEED_DATASETS, { licence: 'Unknown' });
    expect(unknownLicenceMatches.length).toBe(1);
    expect(unknownLicenceMatches[0].id).toBe('ds-cpgrams-disposal-turnaround');

    const engine = createDataQualityGovernanceEngine({ enforceClientPermission: true });
    setCurrentActor({ id: 'u1', role: 'citizen' });
    expect(() =>
      engine.moderateItem({ id: 'u1', role: 'citizen' }, {
        targetKind: 'dataset',
        targetId: 'ds-lgd-local-body-codes',
        decision: SOURCE_REVIEW_STATES.APPROVED,
        reason: 'Citizen attempt',
      })
    ).toThrow();

    setCurrentActor({ id: 'a1', role: 'admin' });
    expect(() =>
      engine.moderateItem({ id: 'a1', role: 'admin' }, {
        targetKind: 'dataset',
        targetId: 'ds-cpgrams-disposal-turnaround',
        decision: SOURCE_REVIEW_STATES.APPROVED,
        reason: 'Trying to approve unknown licence',
      })
    ).toThrow(/Unknown licence/);

    const modRes = engine.moderateItem({ id: 'a1', role: 'admin' }, {
      targetKind: 'dataset',
      targetId: 'ds-lgd-local-body-codes',
      decision: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
      reason: 'Duplicate LGD-27002 confirmed against directory',
    });
    expect(modRes.audit.entryHash).toMatch(/^[a-f0-9]{64}$/);
    expect(engine.getAuditLog({ id: 'a1', role: 'admin' })).toHaveLength(1);

    const v0 = {
      schemaVersion: 'chs-data-quality-portal/v0',
      consentGranted: true,
      selectedDatasetId: 'ds-nfsa-fps-allocation',
      summaryDraft: 'Draft note',
    };
    const migrated = migrateDataQualityPortalState(v0);
    expect(migrated.schemaVersion).toBe('chs-data-quality-portal/v1');
    expect(migrated.migratedFrom).toBe('chs-data-quality-portal/v0');
    const rolled = rollbackDataQualityPortalState(migrated);
    expect(rolled.schemaVersion).toBe('chs-data-quality-portal/v0');
    expect(rolled.summaryDraft).toBe('Draft note');
  });
});

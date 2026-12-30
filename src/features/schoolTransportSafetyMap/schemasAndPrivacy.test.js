import { describe, expect, it } from 'vitest';
import {
  DATA_LAYERS,
  DOCUMENT_KINDS,
  SCHEMA_VERSION,
  computeSha256Checksum,
  isPeriodActiveOnDate,
  isValidEffectivePeriod,
  isValidIsoDate,
  isValidIsoTimestamp,
  migrateDocumentToCurrentVersion,
  sealDocumentRecord,
  validateAuthority,
  validateDocument,
  validateLocation,
  validateRoute,
  validateStatusRecord,
  validateStop,
  verifyDocumentChecksum,
} from './schemas.js';
import {
  PERMISSIONS,
  ROLES,
  assertPermission,
  canTransitionModeration,
  detectSensitiveText,
  escapeCsvFormulaCell,
  findForbiddenSensitiveKeys,
  hasPermission,
  isOfficialGovernmentUrl,
  normalizeRole,
  redactSensitiveText,
  stripForbiddenKeysDeep,
} from './privacy.js';
import { SOURCE_DIRECTORY, validateSourceDirectory } from './catalog.js';

describe('schemas & date validity (#5608)', () => {
  it('validates real calendar dates, ISO timestamps, and non-inverted effective periods', () => {
    expect(isValidIsoDate('2026-12-28')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2025-02-29')).toBe(false);

    expect(isValidIsoTimestamp('2026-12-27T06:45:00+05:30')).toBe(true);
    expect(isValidIsoTimestamp('2026-02-30T06:45:00Z')).toBe(false);

    expect(isValidEffectivePeriod({ effectiveFrom: '2026-07-01', effectiveTo: '2027-03-31' })).toBe(true);
    expect(isValidEffectivePeriod({ effectiveFrom: '2026-12-28', effectiveTo: '2026-12-01' })).toBe(false);
    expect(isPeriodActiveOnDate({ effectiveFrom: '2026-12-27', effectiveTo: '2027-01-05' }, '2026-12-28')).toBe(true);
    expect(isPeriodActiveOnDate({ effectiveFrom: '2026-12-27', effectiveTo: '2027-01-05' }, '2027-01-06')).toBe(false);
  });

  it('migrates v0.9.0 flat records to v1.0.0 and computes/verifies deterministic & SHA-256 checksums', async () => {
    const legacyDoc = {
      schemaVersion: '0.9.0',
      id: 'doc-legacy-01',
      routeId: 'route-dl-narela-01',
      authorityId: 'auth-dl-dtc-doe',
      locationId: 'loc-dl-narela-ggsss',
      documentKind: DOCUMENT_KINDS.DISRUPTION_NOTICE,
      title: 'Legacy Culvert Diversion Notice',
      issuer: 'DTC North Cell',
      referenceNumber: 'DTC/2026/09',
      version: 1,
      sourceName: 'Transport GNCTD',
      sourceUrl: 'https://transport.delhi.gov.in/',
      publishedAt: '2026-12-20',
      lastVerifiedDate: '2026-12-21',
      effectiveFrom: '2026-12-20',
      effectiveTo: '2026-12-31',
    };

    const migrated = migrateDocumentToCurrentVersion(legacyDoc);
    expect(migrated.migrated).toBe(true);
    expect(migrated.fromVersion).toBe('0.9.0');
    expect(migrated.toVersion).toBe(SCHEMA_VERSION);
    expect(migrated.record.dataLayer).toBe(DATA_LAYERS.OFFICIAL);

    const sealed = sealDocumentRecord(migrated.record);
    expect(verifyDocumentChecksum(sealed).valid).toBe(true);
    expect(validateDocument(sealed)).toEqual([]);

    const sha = await computeSha256Checksum(sealed);
    expect(sha).toMatch(/^(?:sha256:[a-f0-9]{64}|fnv1a64:[a-f0-9]{16})$/);

    const tampered = { ...sealed, title: 'Tampered title without updating digest' };
    expect(verifyDocumentChecksum(tampered).valid).toBe(false);
  });

  it('validates normalized entity schemas and blocks out-of-scope decision fields', () => {
    expect(validateAuthority({ id: 'x', name: 'A' }).length).toBeGreaterThan(0);
    expect(validateLocation({ id: 'x' }).length).toBeGreaterThan(0);
    expect(validateRoute({ id: 'x' }).length).toBeGreaterThan(0);
    expect(validateStop({ id: 'x', sequenceOrder: 0 }).length).toBeGreaterThan(0);
    expect(validateStatusRecord({ id: 'x' }).length).toBeGreaterThan(0);

    const disruptionMissingIssuer = {
      id: 'doc-disrupt-bad',
      seriesId: 'series-bad',
      routeId: 'route-dl-narela-01',
      authorityId: 'auth-dl-dtc-doe',
      locationId: 'loc-dl-narela-ggsss',
      documentKind: DOCUMENT_KINDS.DISRUPTION_NOTICE,
      status: 'active_disruption',
      title: 'Missing Issuer & Bad Date Notice',
      referenceNumber: 'BAD/01',
      version: 1,
      automaticApproval: true,
      effectivePeriod: { effectiveFrom: '2026-12-28', effectiveTo: '2026-12-20' },
      provenance: {
        sourceName: 'Test',
        publishedAt: '2026-12-25',
        retrievedAt: '2026-12-24T10:00:00Z',
        lastVerifiedDate: '2026-12-24',
        retrievalStatus: 'verified',
      },
    };
    const errs = validateDocument(disruptionMissingIssuer);
    expect(errs.some((e) => e.includes('official issuer'))).toBe(true);
    expect(errs.some((e) => e.includes('issuedAt'))).toBe(true);
    expect(errs.some((e) => e.includes('effectivePeriod'))).toBe(true);
    expect(errs.some((e) => e.includes('automaticApproval'))).toBe(true);
    expect(errs.some((e) => e.includes('retrievedAt cannot precede publishedAt'))).toBe(true);
  });
});

describe('privacy, student-location guards & permission boundaries (#5608)', () => {
  it('blocks student-level location keys and redacts embedded personal/home-location text', () => {
    const payload = {
      routeId: 'route-dl-narela-01',
      nested: {
        studentHomeAddress: 'House 22, Sector 7',
        homeCoordinates: '28.6139, 77.2090',
        apaarId: '123456789012',
      },
    };
    expect(findForbiddenSensitiveKeys(payload)).toEqual([
      'nested.studentHomeAddress',
      'nested.homeCoordinates',
      'nested.apaarId',
    ]);
    const stripped = stripForbiddenKeysDeep(payload);
    expect(stripped.nested).toEqual({});

    const raw = 'Student: Rohan House No: 45B coords 28.6139, 77.2090 call 9876543210 or mail parent@example.org';
    expect(detectSensitiveText(raw)).toEqual(
      expect.arrayContaining(['email', 'indian_phone', 'gps_coords', 'student_or_home_label']),
    );
    const masked = redactSensitiveText(raw);
    expect(masked).not.toContain('9876543210');
    expect(masked).not.toContain('parent@example.org');
    expect(masked).not.toContain('28.6139');
  });

  it('enforces official HTTPS domain checks, formula-safe CSV cells, and RBAC permission boundaries', () => {
    expect(isOfficialGovernmentUrl('https://transport.delhi.gov.in/')).toBe(true);
    expect(isOfficialGovernmentUrl('http://transport.delhi.gov.in/')).toBe(false);
    expect(isOfficialGovernmentUrl('https://example.com/bus')).toBe(false);
    expect(validateSourceDirectory(SOURCE_DIRECTORY)).toEqual([]);

    expect(escapeCsvFormulaCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCsvFormulaCell('+1234')).toBe('"\'+1234"');

    expect(normalizeRole('unknown-role')).toBe(ROLES.PUBLIC_VIEWER);
    expect(hasPermission(ROLES.PUBLIC_VIEWER, PERMISSIONS.RUN_INGESTION_BATCH)).toBe(false);
    expect(() => assertPermission(ROLES.PUBLIC_VIEWER, PERMISSIONS.RUN_INGESTION_BATCH)).toThrow(
      /Permission denied/,
    );
    expect(hasPermission(ROLES.EDITOR, PERMISSIONS.RUN_INGESTION_BATCH)).toBe(true);

    expect(canTransitionModeration(ROLES.PUBLIC_VIEWER, 'queued', 'under_review')).toBe(false);
    expect(canTransitionModeration(ROLES.REVIEWER, 'queued', 'under_review')).toBe(true);
    expect(
      canTransitionModeration(ROLES.EDITOR, 'held_sensitive', 'verified_for_update', {
        containsSensitive: true,
      }),
    ).toBe(false);
    expect(
      canTransitionModeration(ROLES.EDITOR, 'under_review', 'verified_for_update', {
        containsSensitive: false,
      }),
    ).toBe(true);
  });
});

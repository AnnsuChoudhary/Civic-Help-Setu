import { describe, expect, it } from 'vitest';
import {
  DOCUMENT_KINDS,
  SCHEMA_VERSION,
  assertNoOutOfScopeClaims,
  computeCanonicalDigestSync,
  computeSha256Checksum,
  isValidEffectivePeriod,
  isValidIsoDate,
  migrateDocumentToCurrentVersion,
  sealDocumentRecord,
  validateAuthority,
  validateDocument,
  validateLocation,
} from './schemas.js';
import {
  PERMISSIONS,
  ROLES,
  assertPermission,
  canTransitionModeration,
  csvSafeCell,
  detectSensitiveText,
  findForbiddenSensitiveKeys,
  isOfficialGovernmentUrl,
  redactSensitiveText,
} from './privacy.js';

describe('normalized schemas, dates, checksums & out-of-scope guards (#5607)', () => {
  const authority = {
    id: 'auth-mh-meda',
    name: 'MEDA Pune',
    authorityKind: 'state_designated_agency',
    state: 'Maharashtra',
    jurisdictionKey: 'Maharashtra / Pune / Central',
    officialPortalUrl: 'https://mahapwd.gov.in/',
  };

  const location = {
    id: 'loc-mh-pune-01',
    buildingCode: 'MH-PUNE-01',
    buildingName: 'Pune Civic Hospital Block',
    buildingType: 'hospital',
    floorAreaSqm: 5000,
    state: 'Maharashtra',
    district: 'Pune',
    cityOrWard: 'Ward 4',
    jurisdictionKey: 'Maharashtra / Pune / Ward 4',
    authorityId: 'auth-mh-meda',
  };

  const validDoc = {
    id: 'doc-mh-audit-v1',
    seriesId: 'doc-mh-audit',
    projectId: 'proj-mh-01',
    authorityId: 'auth-mh-meda',
    locationId: 'loc-mh-pune-01',
    documentKind: DOCUMENT_KINDS.ENERGY_AUDIT,
    title: 'Baseline Energy Audit',
    referenceNumber: 'MEDA/2026/01',
    version: 1,
    previousVersion: null,
    status: 'baseline_established',
    effectivePeriod: { effectiveFrom: '2026-01-10', effectiveTo: '2026-12-31' },
    provenance: {
      sourceName: 'MEDA Portal',
      sourceUrl: 'https://beeindia.gov.in/',
      referenceNumber: 'MEDA/2026/01',
      publishedAt: '2026-01-10',
      retrievedAt: '2026-12-20T09:00:00Z',
      lastVerifiedDate: '2026-12-20',
      retrievalStatus: 'verified',
    },
  };

  it('validates real calendar dates and rejects impossible or inverted effective periods', () => {
    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2025-02-29')).toBe(false);
    expect(isValidEffectivePeriod({ effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31' })).toBe(true);
    expect(isValidEffectivePeriod({ effectiveFrom: '2026-12-31', effectiveTo: '2026-01-01' })).toBe(false);
    expect(isValidEffectivePeriod({ effectiveFrom: '2026-02-30', effectiveTo: null })).toBe(false);
  });

  it('enforces authority-location-document jurisdiction boundaries and date consistency', () => {
    const authMap = new Map([[authority.id, authority]]);
    const locMap = new Map([[location.id, location]]);

    expect(validateAuthority(authority)).toEqual([]);
    expect(validateLocation(location, authMap)).toEqual([]);
    expect(validateDocument(validDoc, { authoritiesById: authMap, locationsById: locMap })).toEqual([]);

    const wrongStateLoc = { ...location, state: 'Karnataka' };
    expect(validateLocation(wrongStateLoc, authMap).join(' ')).toMatch(/Jurisdiction boundary mismatch/);

    const badDateDoc = {
      ...validDoc,
      provenance: { ...validDoc.provenance, publishedAt: '2026-12-25', lastVerifiedDate: '2026-12-20' },
    };
    expect(validateDocument(badDateDoc, { authoritiesById: authMap, locationsById: locMap }).join(' ')).toMatch(
      /publishedAt cannot be after lastVerifiedDate/,
    );
  });

  it('migrates v0.9.0 documents to v1.0.0 and produces deterministic canonical checksums', async () => {
    const legacy = {
      schemaVersion: '0.9.0',
      id: 'doc-legacy-1',
      projectId: 'proj-mh-01',
      authorityId: 'auth-mh-meda',
      locationId: 'loc-mh-pune-01',
      documentKind: DOCUMENT_KINDS.FUNDING_ORDER,
      title: 'Legacy Sanction',
      referenceNumber: 'LEG/01',
      documentVersion: 1,
      status: 'grant_sanctioned',
      effectiveFrom: '2026-01-05',
      sourceName: 'MEDA',
      sourceUrl: 'https://mahapwd.gov.in/',
      retrievedAt: '2026-12-01T10:00:00Z',
      lastVerifiedDate: '2026-12-01',
    };
    const migrated = migrateDocumentToCurrentVersion(legacy);
    expect(migrated.migrated).toBe(true);
    expect(migrated.record.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.record.effectivePeriod.effectiveFrom).toBe('2026-01-05');

    const sealed = sealDocumentRecord(migrated.record);
    const resealed = sealDocumentRecord(sealed);
    expect(resealed.provenance.canonicalDigest).toBe(sealed.provenance.canonicalDigest);
    expect(resealed.provenance.checksum).toBe(sealed.provenance.checksum);
    expect(sealed.provenance.checksum).toMatch(/^fnv1a64:[a-f0-9]{16}$/);
    expect(computeCanonicalDigestSync({ a: 1, b: 2 })).toBe(computeCanonicalDigestSync({ b: 2, a: 1 }));
    const sha = await computeSha256Checksum({ a: 1, b: 2 });
    expect(sha).toMatch(/^(sha256:[a-f0-9]{64}|fnv1a64:[a-f0-9]{16})$/);
  });

  it('rejects out-of-scope automatic approvals, certifications, payments, and legal determinations', () => {
    expect(() => assertNoOutOfScopeClaims({ automaticApproval: true })).toThrow(/Out-of-scope/);
    expect(() => assertNoOutOfScopeClaims({ certifiedSavings: true })).toThrow(/Out-of-scope/);
    expect(() => assertNoOutOfScopeClaims({ paymentProcessed: true })).toThrow(/Out-of-scope/);
    expect(() => assertNoOutOfScopeClaims({ legalDetermination: 'violation' })).toThrow(/Out-of-scope/);
  });
});

describe('privacy, PII redaction, URL validation & permission boundaries (#5607)', () => {
  it('allows only official HTTPS URLs and blocks credentials or lookalike domains', () => {
    expect(isOfficialGovernmentUrl('https://beeindia.gov.in/programs')).toBe(true);
    expect(isOfficialGovernmentUrl('https://eprocure.gov.in/')).toBe(true);
    expect(isOfficialGovernmentUrl('http://beeindia.gov.in/')).toBe(false);
    expect(isOfficialGovernmentUrl('https://beeindia.gov.in.attacker.test/')).toBe(false);
    expect(isOfficialGovernmentUrl('https://user:pass@beeindia.gov.in/')).toBe(false);
    expect(isOfficialGovernmentUrl('javascript:alert(1)')).toBe(false);
  });

  it('detects forbidden PII keys, redacts sensitive strings, and neutralizes CSV formula injection', () => {
    expect(findForbiddenSensitiveKeys({ nested: { aadhaar: '1234', phone: '9876543210' } })).toEqual([
      'nested.aadhaar',
      'nested.phone',
    ]);
    const text = 'Contact engineer@gov.in or 9876543210 with Aadhaar 1234 5678 9012';
    expect(detectSensitiveText(text)).toEqual(['email', 'aadhaar', 'phone']);
    const clean = redactSensitiveText(text);
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('1234 5678 9012');
    expect(clean).not.toContain('engineer@gov.in');

    expect(csvSafeCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(csvSafeCell('+SUM(A1:A2)')).toBe(`"'+SUM(A1:A2)"`);
    expect(csvSafeCell('Normal text')).toBe(`"Normal text"`);
  });

  it('enforces RBAC role permissions and sensitive moderation hold gates', () => {
    expect(() => assertPermission(ROLES.PUBLIC_VIEWER, PERMISSIONS.RUN_INGESTION_BATCH)).toThrow(/Permission denied/);
    expect(() => assertPermission(ROLES.CONTRIBUTOR, PERMISSIONS.RESOLVE_CONFLICT_ITEM)).toThrow(/Permission denied/);
    expect(() => assertPermission(ROLES.EDITOR, PERMISSIONS.RUN_INGESTION_BATCH)).not.toThrow();

    expect(canTransitionModeration(ROLES.PUBLIC_VIEWER, 'queued', 'under_review')).toBe(false);
    expect(canTransitionModeration(ROLES.REVIEWER, 'queued', 'under_review')).toBe(true);
    // Sensitive records cannot advance directly to verification/resolution while flagged sensitive
    expect(
      canTransitionModeration(ROLES.EDITOR, 'under_review', 'verified_for_update', {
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

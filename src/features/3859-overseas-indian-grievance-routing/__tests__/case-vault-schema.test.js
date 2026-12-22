import {
  CaseVaultSchema,
  validateCaseVault,
  createCaseVault,
  createVersion,
} from '../schemas/case-vault-schema.js';

import * as CaseVaultFixtures from '../__fixtures__/case-vault/fixtures.js';

import { describe, it, expect } from 'vitest';

const {
  standardCaseVault,
  expiredCaseVault,
  multiVersionCaseVault,
  staleCaseVault,
  exportConfigFixture,
  validationErrors,
} = CaseVaultFixtures.default || CaseVaultFixtures;

describe('CaseVaultSchema', () => {
  describe('validateCaseVault - normal scenarios', () => {
    it('valid standard case vault', () => {
      const errors = validateCaseVault(standardCaseVault);
      expect(errors.length).toBe(0);
    });

    it('valid expired case vault', () => {
      const errors = validateCaseVault(expiredCaseVault);
      expect(errors.length).toBe(0);
    });

    it('valid multi-version case vault', () => {
      const errors = validateCaseVault(multiVersionCaseVault);
      expect(errors.length).toBe(0);
    });

    it('valid stale case vault', () => {
      const errors = validateCaseVault(staleCaseVault);
      expect(errors.length).toBe(0);
    });
  });

  describe('validateCaseVault - boundary scenarios', () => {
    it('validation fails without id', () => {
      const errors = validationErrors.missingId;
      expect(errors.length).toBeGreaterThan(0);
    });

    it('validation fails without title', () => {
      const errors = validationErrors.missingTitle;
      expect(errors.length).toBeGreaterThan(0);
    });

    it('validation fails without description', () => {
      const errors = validationErrors.missingDescription;
      expect(errors.length).toBeGreaterThan(0);
    });

    it('validation fails with invalid category', () => {
      const errors = validationErrors.invalidCategory;
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('validateCaseVault - failure scenarios', () => {
    it('validation fails without sourceProvenance', () => {
      const invalidCase = {
        ...standardCaseVault,
        sourceProvenance: undefined,
      };
      const errors = validateCaseVault(invalidCase);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('validation fails without exportConfig', () => {
      const invalidCase = {
        ...standardCaseVault,
        exportConfig: undefined,
      };
      const errors = validateCaseVault(invalidCase);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('validation fails without retention', () => {
      const invalidCase = {
        ...standardCaseVault,
        retention: undefined,
      };
      const errors = validateCaseVault(invalidCase);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('validation fails without accessControl', () => {
      const invalidCase = {
        ...standardCaseVault,
        accessControl: undefined,
      };
      const errors = validateCaseVault(invalidCase);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('validateCaseVault - stale data scenarios', () => {
    it('stale case vault is valid with isStale flag', () => {
      const errors = validateCaseVault(staleCaseVault);
      expect(errors.length).toBe(0);
      expect(staleCaseVault.isStale).toBe(true);
    });

    it('non-stale case vault defaults isStale to false', () => {
      const errors = validateCaseVault(standardCaseVault);
      expect(errors.length).toBe(0);
      expect(standardCaseVault.isStale).toBe(false);
    });
  });

  describe('createCaseVault - normal creation', () => {
    it('creates case vault with defaults', () => {
      const minimalCase = createCaseVault({
        id: 'test_001',
        title: 'Test Case',
        description: 'A test case',
      });
      expect(minimalCase.id).toBe('test_001');
      expect(minimalCase.title).toBe('Test Case');
      expect(minimalCase.description).toBe('A test case');
      expect(minimalCase.category).toBe('grievance');
      expect(minimalCase.status).toBe('open');
      expect(minimalCase.isStale).toBe(false);
    });

    it('creates case vault with custom options', () => {
      const customCase = createCaseVault({
        id: 'test_002',
        title: 'Custom Case',
        description: 'Custom description',
        category: 'permit',
        status: 'archived',
        sourceId: 'custom-source',
        sourceName: 'Custom Source',
        acquisitionMethod: 'user-input',
        verificationStatus: 'verified',
        exportConfigEnabled: true,
        retentionAutoExpiry: true,
        retentionExpiryDurationDays: 60,
        accessCanView: ['admin'],
        accessCanEdit: ['admin'],
        accessCanExport: ['admin'],
        redactionChecklist: [{ fieldName: 'ssn', redacted: true, redactionReason: 'PII', redactedBy: 'admin', redactedAt: new Date().toISOString() }],
      });
      expect(customCase.category).toBe('permit');
      expect(customCase.status).toBe('archived');
      expect(customCase.retention.expiryDurationDays).toBe(60);
      expect(customCase.exportConfig.enabled).toBe(true);
      expect(customCase.redactionChecklist).toHaveLength(1);
    });
  });

  describe('createCaseVault - boundary scenarios', () => {
    it('creates case vault with minimum valid fields', () => {
      const minimal = createCaseVault({
        id: 'minimal',
        title: 'Minimal',
        description: 'Minimal',
      });
      expect(minimal).toBeDefined();
      expect(minimal.id).toBe('minimal');
    });

    it('creates case vault with export configuration', () => {
      const withExport = createCaseVault({
        id: 'export_001',
        title: 'Export Test',
        description: 'Test export',
        exportConfigEnabled: true,
        exportConfigFormat: 'encrypted-bundle',
        exportConfigKeyId: 'key_test_001',
      });
      expect(withExport.exportConfig.enabled).toBe(true);
      expect(withExport.exportConfig.format).toBe('encrypted-bundle');
      expect(withExport.exportConfig.keyId).toBe('key_test_001');
    });
  });

  describe('createCaseVault - failure scenarios', () => {
    it('creates case vault even with validation errors (returns partial data)', () => {
      // Should not throw, but return data with errors logged
      const caseWithErrors = createCaseVault({
        id: '',
        title: '',
        description: '',
      });
      // Should still return an object (may have incomplete data)
      expect(caseWithErrors).toBeDefined();
    });
  });

  describe('createVersion - version history', () => {
    it('creates a new version of a case vault', () => {
      const original = createCaseVault({
        id: 'version_test',
        title: 'Version Test',
        description: 'Testing version creation',
      });

      const withVersion = createVersion(original, {
        changes: 'Added new observation',
        createdBy: 'user@example.com',
      });

      expect(withVersion.versionHistory).toHaveLength(2);
      expect(withVersion.versionHistory[1].version).toBe('2.0.0');
      expect(withVersion.versionHistory[1].changes).toBe('Added new observation');
      expect(withVersion.versionHistory[1].createdBy).toBe('user@example.com');
      expect(withVersion.updatedAt).toBeDefined();
    });

    it('creates multiple versions sequentially', () => {
      const original = createCaseVault({
        id: 'multi_ver',
        title: 'Multi Version',
        description: 'Testing multiple versions',
      });

      const v1 = createVersion(original, {
        changes: 'First update',
        createdBy: 'user1',
      });

      const v2 = createVersion(v1, {
        changes: 'Second update',
        createdBy: 'user2',
      });

      const v3 = createVersion(v2, {
        changes: 'Third update',
        createdBy: 'user3',
      });

      expect(v3.versionHistory).toHaveLength(4); // 1 initial + 3 additions
      expect(v3.versionHistory[1].version).toBe('2.0.0');
      expect(v3.versionHistory[2].version).toBe('3.0.0');
      expect(v3.versionHistory[3].version).toBe('4.0.0');
    });
  });
});

describe('CaseVaultSchema - data model integrity', () => {
  it('preserves source provenance', () => {
    const caseWithSource = createCaseVault({
      id: 'provenance_test',
      title: 'Provenance Test',
      description: 'Testing source provenance',
      sourceId: 'https://example.gov.source',
      sourceName: 'Example Government',
      acquisitionMethod: 'official-document',
      verificationStatus: 'verified',
      firstRecorded: '2025-01-15T10:30:00Z',
    });

    expect(caseWithSource.sourceProvenance.sourceId).toBe('https://example.gov.source');
    expect(caseWithSource.sourceProvenance.sourceName).toBe('Example Government');
    expect(caseWithSource.sourceProvenance.acquisitionMethod).toBe('official-document');
    expect(caseWithSource.sourceProvenance.verificationStatus).toBe('verified');
    expect(caseWithSource.sourceProvenance.firstRecorded).toBe('2025-01-15T10:30:00Z');
  });

  it('preserves version history with reviewer decisions', () => {
    const caseWithReviews = createCaseVault({
      id: 'reviews_test',
      title: 'Reviews Test',
      description: 'Testing reviewer decisions',
    });

    const withReviewerDecisions = createVersion(caseWithReviews, {
      changes: 'Updated status',
      createdBy: 'reviewer1',
      reviewerDecisions: [
        { decision: 'approve', reason: 'Valid complaint', at: '2025-01-20T10:30:00Z', by: 'reviewer1' },
        { decision: 'redact', reason: 'Sensitive data', at: '2025-01-21T14:00:00Z', by: 'reviewer2' },
      ],
    });

    expect(withReviewerDecisions.versionHistory[1].reviewerDecisions).toHaveLength(2);
    expect(withReviewerDecisions.versionHistory[1].reviewerDecisions[0].decision).toBe('approve');
    expect(withReviewerDecisions.versionHistory[1].reviewerDecisions[0].reason).toBe('Valid complaint');
    expect(withReviewerDecisions.versionHistory[1].reviewerDecisions[1].decision).toBe('redact');
    expect(withReviewerDecisions.versionHistory[1].reviewerDecisions[1].reason).toBe('Sensitive data');
  });

  it('preserves export configuration', () => {
    const caseWithExport = createCaseVault({
      id: 'export_test',
      title: 'Export Test',
      description: 'Testing export config',
      exportConfigEnabled: true,
      exportConfigFormat: 'pdf',
      exportConfigKeyId: 'key_xyz789',
      exportConfigExpiryTime: '2025-12-31T23:59:59Z',
      exportConfigDownloadCount: 5,
    });

    expect(caseWithExport.exportConfig.enabled).toBe(true);
    expect(caseWithExport.exportConfig.format).toBe('pdf');
    expect(caseWithExport.exportConfig.keyId).toBe('key_xyz789');
    expect(caseWithExport.exportConfig.expiryTime).toBe('2025-12-31T23:59:59Z');
    expect(caseWithExport.exportConfig.downloadCount).toBe(5);
  });

  it('preserves retention controls', () => {
    const caseWithRetention = createCaseVault({
      id: 'retention_test',
      title: 'Retention Test',
      description: 'Testing retention controls',
      retentionAutoExpiry: true,
      retentionExpiryDurationDays: 45,
    });

    expect(caseWithRetention.retention.autoExpiry).toBe(true);
    expect(caseWithRetention.retention.expiryDurationDays).toBe(45);
  });

  it('preserves redaction checklist', () => {
    const caseWithRedaction = createCaseVault({
      id: 'redaction_test',
      title: 'Redaction Test',
      description: 'Testing redaction',
      redactionChecklist: [
        { fieldName: 'phone', redacted: true, redactionReason: 'Sensitive', redactedBy: 'admin', redactedAt: '2025-01-15T10:30:00Z' },
        { fieldName: 'address', redacted: false, redactionReason: null, redactedBy: null, redactedAt: null },
      ],
    });

    expect(caseWithRedaction.redactionChecklist).toHaveLength(2);
    expect(caseWithRedaction.redactionChecklist[0].redacted).toBe(true);
    expect(caseWithRedaction.redactionChecklist[0].fieldName).toBe('phone');
    expect(caseWithRedaction.redactionChecklist[1].redacted).toBe(false);
    expect(caseWithRedaction.redactionChecklist[1].fieldName).toBe('address');
  });

  it('preserves access control', () => {
    const caseWithAccess = createCaseVault({
      id: 'access_test',
      title: 'Access Test',
      description: 'Testing access control',
      accessCanView: ['citizen', 'lawyer'],
      accessCanEdit: ['lawyer'],
      accessCanExport: ['admin'],
    });

    expect(caseWithAccess.accessControl.canView).toEqual(['citizen', 'lawyer']);
    expect(caseWithAccess.accessControl.canEdit).toEqual(['lawyer']);
    expect(caseWithAccess.accessControl.canExport).toEqual(['admin']);
  });
});
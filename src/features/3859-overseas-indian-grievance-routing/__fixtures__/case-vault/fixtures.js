/**
 * Case Vault Synthetic Fixtures
 * 
 * Synthetic fixtures for development, testing, and demos.
 * No real data and no writes to production storage.
 */

import { createCaseVault, validateCaseVault } from '../../schemas/case-vault-schema.js';

// --- Standard case vault fixture ---
const standardCaseVault = createCaseVault({
  id: 'case_vault_001',
  title: 'Public Service Grievance - Water Supply',
  description: 'Complaint regarding unreliable water supply in housing colony',
  category: 'grievance',
  status: 'open',
  sourceId: 'https://example.gov.in/water-supply',
  sourceName: 'Local Municipal Corporation',
  acquisitionMethod: 'official-document',
  verificationStatus: 'verified',
  createdBy: 'nsoc26-team',
  exportConfigEnabled: true,
  exportConfigKeyId: 'key_standard_001',
  retentionAutoExpiry: true,
  retentionExpiryDurationDays: 90,
  accessCanView: ['citizen', 'admin'],
  accessCanEdit: ['admin'],
  accessCanExport: ['admin'],
  redactionChecklist: [
    {
      fieldName: 'phoneNumber',
      redacted: true,
      redactionReason: 'Sensitive personal contact information',
      redactedBy: 'admin',
      redactedAt: '2025-01-15T10:30:00Z',
    },
  ],
});

// Validate the standard fixture
const standardValidation = validateCaseVault(standardCaseVault);

// --- Expired case vault fixture ---
const expiredCaseVault = createCaseVault({
  id: 'case_vault_002',
  title: 'Permit Application - Building Permission',
  description: 'Application for residential building construction permit',
  category: 'permit',
  status: 'archived',
  sourceId: 'https://example.gov.in/permit-app',
  sourceName: 'Department of Urban Development',
  acquisitionMethod: 'user-input',
  verificationStatus: 'verified',
  retentionAutoExpiry: true,
  retentionExpiryDurationDays: 30,
  exportConfigEnabled: false,
  accessCanView: ['citizen'],
  accessCanEdit: [],
  accessCanExport: [],
});

// --- Case vault with multiple versions ---
const multiVersionCaseVault = createCaseVault({
  id: 'case_vault_003',
  title: 'Employment Complaint - Wage Dispute',
  description: 'Complaint regarding unpaid wages',
  category: 'grievance',
  status: 'in-review',
  sourceId: 'https://example.labor.gov/employment',
  sourceName: 'Labor Department',
  acquisitionMethod: 'interview',
  verificationStatus: 'pending',
  exportConfigEnabled: true,
  exportConfigKeyId: 'key_multi_003',
  exportConfigFormat: 'encrypted-bundle',
  retentionAutoExpiry: false,
  accessCanView: ['citizen', 'lawyer', 'admin'],
  accessCanEdit: ['lawyer', 'admin'],
  accessCanExport: ['admin'],
});

// --- Stale case vault fixture (offline data) ---
const staleCaseVault = createCaseVault({
  id: 'case_vault_004',
  title: 'Old Record - Offline Case',
  description: 'Case record that has been offline for extended period',
  category: 'grievance',
  status: 'closed',
  sourceId: 'https://example.gov.in/old-record',
  sourceName: 'Old Authority',
  acquisitionMethod: 'manual-entry',
  verificationStatus: 'unverified',
  isStale: true,
  exportConfigEnabled: false,
  retentionAutoExpiry: true,
  retentionExpiryDurationDays: 14,
  accessCanView: ['admin'],
  accessCanEdit: [],
  accessCanExport: [],
});

// --- Export configuration fixture ---
const exportConfigFixture = {
  ...standardCaseVault.exportConfig,
  keyId: 'key_abc123',
  format: 'encrypted-bundle',
  expiryTime: '2025-12-31T23:59:59Z',
  downloadCount: 3,
};

export default {
  standardCaseVault,
  standardValidation,
  expiredCaseVault,
  multiVersionCaseVault,
  staleCaseVault,
  exportConfigFixture,
  validationErrors: {
    missingId: validateCaseVault({ title: 'Test', description: 'Test' }),
    missingTitle: validateCaseVault({ id: '1', description: 'Test' }),
    missingDescription: validateCaseVault({ id: '1', title: 'Test' }),
    invalidCategory: validateCaseVault({
      id: '1', title: 'Test', description: 'Test', category: 'invalid',
      status: 'open', sourceProvenance: {
        sourceId: 'test', sourceName: 'Test', firstRecorded: new Date().toISOString(),
        acquisitionMethod: 'user-input',
      }, exportConfig: { enabled: false }, retention: { autoExpiry: false },
      redactionChecklist: [], accessControl: { canView: [], canEdit: [], canExport: [] },
    }),
  },
};
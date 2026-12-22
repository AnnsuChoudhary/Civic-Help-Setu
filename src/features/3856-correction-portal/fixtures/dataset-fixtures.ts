// Synthetic fixtures for the Civic Data Correction Request and Version History Portal
// Feature #3856 | Level 3 Implementation
//
// Developer documentation and test fixtures for the correction portal feature.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3856

import type {
  CorrectionRequest,
  CorrectionRequestType,
  CorrectionSeverity,
  CorrectionStatus,
  DatasetMetadata,
  DatasetVersion,
  SourceProvenance,
  VerificationStatus,
  CustodianDecision,
} from '../models'

/**
 * Sample dataset metadata fixture - demonstrates the full data model structure.
 * Used for development, testing, and documentation purposes.
 */
export const sampleDatasetMetadata: DatasetMetadata = {
  datasetId: 'ds-001',
  title: 'Public School Infrastructure Dataset',
  description: 'Comprehensive dataset of school infrastructure including buildings, facilities, and resources across India.',
  licence: 'CC-BY 4.0',
  currentVersion: 'v3',
  versionHistory: [
    {
      version: 'v1',
      createdAt: '2024-01-15T00:00:00.000Z',
      createdBy: 'dataset-owner',
      changes: 'Initial dataset release',
      dataSummary: 'Original release with 15,000 school records',
      isCurrent: false,
      sourceProvenance: {
        id: 'prov-001',
        sourceUrl: 'https://udiseplus.gov.in',
        issuingAuthority: 'Ministry of Education, Government of India',
        publishedAt: '2024-01-10T00:00:00.000Z',
        lastVerified: '2024-03-01T00:00:00.000Z',
        verificationStatus: 'verified',
        isOfficial: true,
        dataVersion: 'v1',
      },
      previousVersion: undefined,
    },
    {
      version: 'v2',
      createdAt: '2024-06-01T00:00:00.000Z',
      createdBy: 'custodian',
      changes: 'Added water facility fields and corrected enrolment numbers',
      dataSummary: 'Updated 2,500 records with water facility data; corrected 150 enrolment figures',
      isCurrent: false,
      relatedCorrectionRequestId: 'cr-2024-001',
      sourceProvenance: {
        id: 'prov-002',
        sourceUrl: 'https://udiseplus.gov.in',
        issuingAuthority: 'Ministry of Education, Government of India',
        publishedAt: '2024-01-10T00:00:00.000Z',
        lastVerified: '2024-05-15T00:00:00.000Z',
        verificationStatus: 'verified',
        isOfficial: true,
        dataVersion: 'v2',
      },
      previousVersion: 'v1',
    },
    {
      version: 'v3',
      createdAt: '2025-01-20T00:00:00.000Z',
      createdBy: 'custodian',
      changes: 'Added electricity access fields; resolved 40 correction requests',
      dataSummary: 'Updated 3,200 records with electricity access data; 40 pending corrections resolved',
      isCurrent: true,
      relatedCorrectionRequestId: 'cr-2024-017',
      sourceProvenance: {
        id: 'prov-003',
        sourceUrl: 'https://udiseplus.gov.in',
        issuingAuthority: 'Ministry of Education, Government of India',
        publishedAt: '2024-01-10T00:00:00.000Z',
        lastVerified: '2025-01-15T00:00:00.000Z',
        verificationStatus: 'verified',
        isOfficial: true,
        dataVersion: 'v3',
      },
      previousVersion: 'v2',
    },
  ],
  openCorrectionRequests: [
    {
      id: 'cr-2024-017',
      requestType: 'data-error',
      severity: 'high',
      status: 'under-review',
      description: 'Enrolment number for GPS Hallipur listed as 250 but should be 280 per attendance records',
      targetDatasetId: 'ds-001',
      targetField: 'enrolment',
      currentValue: '250',
      proposedValue: '280',
      proposedSource: {
        id: 'prov-qr-017',
        sourceUrl: 'https://gps-hallipur.local.gov.in/records',
        issuingAuthority: 'Hallipur Gram Panchayat',
        publishedAt: '2025-01-10T00:00:00.000Z',
        lastVerified: '2025-01-18T00:00:00.000Z',
        verificationStatus: 'verified',
        isOfficial: true,
        dataVersion: 'v3',
      },
      userContext: 'Verified with school headmaster; attendance register shows 280 students',
      submittedAt: '2025-01-18T14:32:00.000Z',
      metadata: {
        reviewCount: 2,
        userNotified: true,
        lastStatusChange: '2025-01-19T10:15:00.000Z',
      },
    },
  ],
  sourceProvenance: {
    id: 'prov-004',
    sourceUrl: 'https://udiseplus.gov.in',
    issuingAuthority: 'Ministry of Education, Government of India',
    publishedAt: '2024-01-10T00:00:00.000Z',
    lastVerified: '2025-01-15T00:00:00.000Z',
    verificationStatus: 'verified',
    isOfficial: true,
    dataVersion: 'v3',
  },
  lastVerified: '2025-01-20T00:00:00.000Z',
  verificationStatus: 'verified',
  isPublic: true,
  tags: ['education', 'infrastructure', 'schools', 'India'],
  ownerContact: {
    name: 'Education Data Team',
    email: 'education-data@gov.in',
  },
}

/**
 * Sample correction request fixtures - various types for testing.
 */
export const sampleCorrectionRequests: CorrectionRequest[] = [
  {
    id: 'cr-2024-001',
    requestType: 'data-error',
    severity: 'medium',
    status: 'published',
    description: 'Incorrect mobile number listed for Primary School, Village X',
    targetDatasetId: 'ds-001',
    targetField: 'contact_number',
    currentValue: '98765 12345',
    proposedValue: '98765 67890',
    proposedSource: {
      id: 'prov-001',
      sourceUrl: 'https://village-x.gov.in/school-records',
      issuingAuthority: 'Village X Panchayat',
      publishedAt: '2024-01-15T00:00:00.000Z',
      lastVerified: '2024-03-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
      dataVersion: 'v1',
    },
    userContext: 'Community volunteer verified the number during a survey',
    submittedAt: '2024-01-20T10:15:00.000Z',
    metadata: {
      reviewCount: 1,
      userNotified: true,
      lastStatusChange: '2024-01-25T14:30:00.000Z',
    },
  },
  {
    id: 'cr-2024-002',
    requestType: 'metadata-error',
    severity: 'low',
    status: 'rejected',
    description: 'School type incorrectly classified as "Primary" when it is actually "Upper Primary"',
    targetDatasetId: 'ds-001',
    targetField: 'school_type',
    currentValue: 'Primary',
    proposedValue: 'Upper Primary',
    userContext: 'School records and infrastructure confirm upper primary status',
    submittedAt: '2024-02-01T09:00:00.000Z',
    metadata: {
      reviewCount: 1,
      userNotified: true,
      lastStatusChange: '2024-02-05T11:00:00.000Z',
    },
  },
  {
    id: 'cr-2024-003',
    requestType: 'licence-error',
    severity: 'high',
    status: 'under-review',
    description: 'Licence term for water connection incorrectly states 5-year duration; should be 10-year',
    targetDatasetId: 'ds-001',
    proposedValue: '10-year licence as per state policy',
    userContext: 'State water policy document JK-2023 confirms 10-year standard',
    submittedAt: '2024-03-15T16:45:00.000Z',
    metadata: {
      reviewCount: 0,
      userNotified: false,
      lastStatusChange: '2024-03-15T16:45:00.000Z',
    },
  },
  {
    id: 'cr-2024-015',
    requestType: 'source-error',
    severity: 'critical',
    status: 'under-review',
    description: 'Source URL for nutrition data points to outdated ministry website',
    targetDatasetId: 'ds-001',
    proposedSource: {
      id: 'prov-015',
      sourceUrl: 'https://new-nutrition-portal.gov.in',
      issuingAuthority: 'Ministry of Women and Child Development',
      publishedAt: '2024-06-01T00:00:00.000Z',
      lastVerified: '2024-06-15T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
      dataVersion: 'v1',
    },
    userContext: 'Old URL redirects to maintenance page; new portal has updated data',
    submittedAt: '2024-06-20T11:30:00.000Z',
    metadata: {
      reviewCount: 1,
      userNotified: false,
      lastStatusChange: '2024-06-20T11:30:00.000Z',
    },
  },
]

/**
 * Sample custodian decision fixtures.
 */
export const sampleCustodianDecisions: CustodianDecision[] = [
  {
    id: 'cd-2024-001',
    correctionRequestId: 'cr-2024-001',
    decision: 'approve',
    notes: 'Correction verified against official school records. Mobile number updated from 98765 12345 to 98765 67890.',
    decisionDate: '2024-01-25T14:30:00.000Z',
    isPublic: true,
    triggersVersion: true,
  },
  {
    id: 'cd-2024-002',
    correctionRequestId: 'cr-2024-002',
    decision: 'reject',
    notes: 'School records confirm the classification as "Primary" per UDISE+ terminology. No change required.',
    decisionDate: '2024-02-05T11:00:00.000Z',
    isPublic: false,
    triggersVersion: false,
  },
  {
    id: 'cd-2024-003',
    correctionRequestId: 'cr-2024-003',
    decision: 'request-changes',
    notes: 'Additional verification needed. Please provide the specific state water policy document reference number.',
    decisionDate: '2024-03-20T10:00:00.000Z',
    isPublic: false,
    triggersVersion: false,
  },
]

/**
 * Example version history entries showing the progression.
 */
export const sampleVersionHistory: DatasetVersion[] = [
  {
    version: 'v1',
    createdAt: '2024-01-15T00:00:00.000Z',
    createdBy: 'dataset-owner',
    changes: 'Initial dataset release',
    dataSummary: 'Original release with 15,000 school records',
    isCurrent: false,
    relatedCorrectionRequestId: undefined,
    sourceProvenance: {
      id: 'prov-001',
      sourceUrl: 'https://udiseplus.gov.in',
      issuingAuthority: 'Ministry of Education, Government of India',
      publishedAt: '2024-01-10T00:00:00.000Z',
      lastVerified: '2024-03-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
      dataVersion: 'v1',
    },
    previousVersion: undefined,
  },
  {
    version: 'v2',
    createdAt: '2024-06-01T00:00:00.000Z',
    createdBy: 'custodian',
    changes: 'Added water facility fields and corrected enrolment numbers',
    dataSummary: 'Updated 2,500 records with water facility data; corrected 150 enrolment figures',
    isCurrent: false,
    relatedCorrectionRequestId: 'cr-2024-001',
    sourceProvenance: {
      id: 'prov-002',
      sourceUrl: 'https://udiseplus.gov.in',
      issuingAuthority: 'Ministry of Education, Government of India',
      publishedAt: '2024-01-10T00:00:00.000Z',
      lastVerified: '2024-05-15T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
      dataVersion: 'v2',
    },
    previousVersion: 'v1',
  },
  {
    version: 'v3',
    createdAt: '2025-01-20T00:00:00.000Z',
    createdBy: 'custodian',
    changes: 'Added electricity access fields; resolved 40 correction requests',
    dataSummary: 'Updated 3,200 records with electricity access data; 40 pending corrections resolved',
    isCurrent: true,
    relatedCorrectionRequestId: 'cr-2024-017',
    sourceProvenance: {
      id: 'prov-003',
      sourceUrl: 'https://udiseplus.gov.in',
      issuingAuthority: 'Ministry of Education, Government of India',
      publishedAt: '2024-01-10T00:00:00.000Z',
      lastVerified: '2025-01-15T00:00:00.000Z',
      verificationStatus: 'verified',
      isOfficial: true,
      dataVersion: 'v3',
    },
    previousVersion: 'v2',
  },
]

/**
 * Example version changelog entries (public view).
 */
export const sampleVersionChangelog: Array<{
  version: string
  createdAt: string
  createdBy: string
  changes: string
  dataSummary: string
  isCustodianApproved: boolean
  relatedCorrectionRequestId?: string
}> = [
  {
    version: 'v1',
    createdAt: '2024-01-15T00:00:00.000Z',
    createdBy: 'dataset-owner',
    changes: 'Initial dataset release',
    dataSummary: 'Original release with 15,000 school records',
    isCustodianApproved: false,
  },
  {
    version: 'v2',
    createdAt: '2024-06-01T00:00:00.000Z',
    createdBy: 'custodian',
    changes: 'Added water facility fields and corrected enrolment numbers',
    dataSummary: 'Updated 2,500 records with water facility data; corrected 150 enrolment figures',
    isCustodianApproved: true,
    relatedCorrectionRequestId: 'cr-2024-001',
  },
  {
    version: 'v3',
    createdAt: '2025-01-20T00:00:00.000Z',
    createdBy: 'custodian',
    changes: 'Added electricity access fields; resolved 40 correction requests',
    dataSummary: 'Updated 3,200 records with electricity access data; 40 pending corrections resolved',
    isCustodianApproved: true,
    relatedCorrectionRequestId: 'cr-2024-017',
  },
]

/**
 * Example correction statistics.
 */
export const sampleCorrectionStatistics = {
  totalRequests: 25,
  pendingReview: 8,
  published: 12,
  rejected: 4,
  averageResolutionDays: 14,
  bySeverity: {
    low: 8,
    medium: 10,
    high: 5,
    critical: 2,
  },
  byStatus: {
    submitted: 3,
    underReview: 8,
    custodianDecided: 7,
    published: 5,
    rejected: 2,
  },
}
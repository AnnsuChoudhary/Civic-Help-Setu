// Civic Data Correction Request and Public Dataset Version History Portal
// Feature #3856 | Level 3 Implementation
//
// Re-exports all public APIs, models, and utilities for this feature.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3856

export { CorrectionRequestType, CorrectionSeverity, CorrectionStatus } from './models'
export type {
  CorrectionRequest,
  DatasetMetadata,
  DatasetVersion,
  VersionChangelogEntry,
  CustodianDecision,
  SourceProvenance,
  VerificationEvidence,
  VerificationStatus,
  CorrectionFormErrors,
  CorrectionRequestFormProps,
} from './models'

export { correctionService } from './services/correctionService'
export { versionHistoryService } from './services/versionHistoryService'

export { CorrectionRequestForm } from './components/CorrectionRequestForm'
export { CorrectionRequestEmptyState } from './components/CorrectionRequestForm'
export { VersionChangelog } from './components/CorrectionRequestForm'
export { VersionComparator } from './components/CorrectionRequestForm'

export { sampleDatasetMetadata, sampleCorrectionRequests, sampleCustodianDecisions } from './fixtures/dataset-fixtures'
export { sampleVersionHistory, sampleVersionChangelog, sampleCorrectionStatistics } from './fixtures/dataset-fixtures'

export * from './docs/DEVELOPMENT_GUIDE'

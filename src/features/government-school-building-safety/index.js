/**
 * @file index.js
 * @description Main entry point for the Government School Building Safety
 * and Essential Facilities Audit feature (#4310).
 * Re-exports all schemas, utilities, and components for use by the broader
 * Civic Help Setu application.
 */

// Re-export schema constants and validators
export {
  GOV_SCHOOL_AUDIT_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionAuditStatus,
  NON_LEGAL_FAULT_DISCLAIMER,
  evaluateSourceProvenance,
  validateSourceRecord,
  validateDimensionValue,
  validateDimensionEntry,
  validateComplaintChannel,
  validateObservationEntry,
  evaluateDimensionFreshness,
  generateAuditSummary,
  checkSourceCompatibility,
} from './schemas/governmentSchoolBuildingSafetySchema.js';

// Re-export utility functions
export * from './utils/sourceUtils.js';
export * from './utils/complaintChannelUtils.js';

// Re-export components
export {
  SchoolDirectoryTable,
  AuditForm,
  StatusTracker,
  ChecklistExport,
};

export default {
  GOV_SCHOOL_AUDIT_SCHEMA_VERSION,
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  AUDIT_STATUSES,
  AUDIT_STATUS_LABELS,
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionAuditStatus,
  evaluateSourceProvenance,
  validateSourceRecord,
  evaluateDimensionFreshness,
  generateAuditSummary,
};
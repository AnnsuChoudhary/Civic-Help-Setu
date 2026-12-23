/**
 * Synthetic fixtures for form change detection and applicant document impact analysis.
 * 
 * Coverage:
 * - Normal scenarios: version unchanged, version changed
 * - Boundary scenarios: unknown form, empty version, uninitialised catalogue
 * - Failure scenarios: service errors, missing data
 * - Stale-data scenarios: form not re-verified, already under review
 * - Privacy safeguards: sensitive field handling, PII protection
 * 
 * NOTE: Form references are defined locally to avoid dependency on external catalogue paths.
 */

// Local form references (simplified - in production would import from catalogue)
export const FORM_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  OUTDATED_UNDER_REVIEW: 'OUTDATED_UNDER_REVIEW',
  WITHDRAWN: 'WITHDRAWN',
});

// Map formId to catalogue entry for fixture references
export const FORM_MAP = {
  up_income_certificate_v1: {
    title: 'Income Certificate',
    departmentIssuer: 'Department of Revenue',
    jurisdiction: 'Uttar Pradesh',
    version: '2024.1',
  },
  up_domicile_certificate_v1: {
    title: 'Domicile Certificate',
    departmentIssuer: 'Department of Revenue',
    jurisdiction: 'Uttar Pradesh',
    version: '2024.1',
  },
  up_old_age_pension_v1: {
    title: 'Old Age Pension Application',
    departmentIssuer: 'Social Welfare Department',
    jurisdiction: 'Uttar Pradesh',
    version: '2024.1',
  },
  up_jan_sunwai_grievance_v1: {
    title: 'Jan Sunwai Citizen Grievance',
    departmentIssuer: 'Public Grievance Directorate',
    jurisdiction: 'Uttar Pradesh',
    version: '2024.3',
  },
};

export const FORM_CHANGE_FIXTURES = Object.freeze([
  // Normal: Version unchanged - no drift detected
  {
    id: 'normal-1',
    name: 'Normal - No drift',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false,
    description: 'Form version matches catalogue - no change detected, guidance remains active.',
    expectedFieldDiffCount: 0,
    expectedAffectedDocuments: 0,
  },
  
  // Normal: Version changed - drift detected
  {
    id: 'normal-2',
    name: 'Normal - Version drift detected',
    formId: 'up_domicile_certificate_v1',
    downloadedVersion: '2025.0',
    expectedDrift: true,
    description: 'Form version changed from 2024.1 to 2025.0 - drift detected, guidance withdrawn for review.',
    expectedFieldDiffCount: 1,
    expectedAffectedDocuments: 1,
  },
  
  // Boundary: Form not found in catalogue
  {
    id: 'boundary-1',
    name: 'Boundary - Unknown form ID',
    formId: 'nonexistent_form_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false,
    description: 'Form not found in catalogue - returns error, no drift detection attempted.',
    shouldThrow: false,
  },
  
  // Boundary: Empty version string
  {
    id: 'boundary-2',
    name: 'Boundary - Empty version',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '',
    expectedDrift: true,
    description: 'Empty version string treated as version mismatch - drift detected.',
    shouldThrow: false,
  },
  
  // Failure: Service not initialized
  {
    id: 'failure-1',
    name: 'Failure - Catalogue not initialised',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false,
    description: 'Service not initialised - should handle gracefully or throw informative error.',
    shouldThrow: true,
    expectedError: 'Catalogue not initialised',
  },
  
  // Stale data: Form not re-verified
  {
    id: 'stale-1',
    name: 'Stale Data - Form not re-verified',
    formId: 'up_old_age_pension_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false,
    description: 'Version unchanged but last verified 90+ days ago - should flag as stale but not drift.',
    isStaleAware: true,
  },
  
  // Stale data: Already under review
  {
    id: 'stale-2',
    name: 'Stale Data - Already under review',
    formId: 'up_jan_sunwai_grievance_v1',
    downloadedVersion: '2024.3',
    expectedDrift: false,
    description: 'Form already in OUTDATED_UNDER_REVIEW status - change detection should respect current state.',
    isStaleAware: true,
  },
  
  // Privacy: Sensitive field change detection
  {
    id: 'privacy-1',
    name: 'Privacy - Sensitive field change detection',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '2025.0',
    expectedDrift: true,
    description: 'Version drift detected - should flag sensitive fields for reviewer review.',
    checkSensitiveFields: true,
  },
  
  // Privacy: Privacy-safe change summary generation
  {
    id: 'privacy-2',
    name: 'Privacy - Privacy-safe change summary generation',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '2025.0',
    expectedDrift: true,
    description: 'Change summary should redact sensitive field values in public-facing views.',
    generatePrivacySafeSummary: true,
  },
]);
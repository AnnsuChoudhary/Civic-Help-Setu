/**
 * International Student Agent Fraud and Tuition Refund Evidence Builder
 * Main Schema Index
 * 
 * Re-exports all sub-modules for convenient importing.
 */

// Core incident & grievance schema
export * from './incident-schema.js';

// Types re-exported for convenience
export type {
  COUNTRIES,
  JURISDICTION_LEVELS,
  INCIDENT_CATEGORIES,
  WORKFLOW_STATES,
  createJurisdiction,
  createIncidentCategory,
  createAuthority,
  createEvidence,
  createSource,
  isSourceStale,
  createWorkflowState,
  transitionWorkflowState,
  routeIncident,
  generateIncidentId,
  generateChronology,
  validateEvidenceType,
  validateCountryCode,
  COUNTRIES as CountryMap,
  SUPPORTED_COUNTRIES,
  getSupportedCountry,
  getSupportedCountryCodes,
  CROSS_BORDER_SCENARIOS,
  INDIAN_JURISDICTIONS,
  WORKFLOW_EXAMPLES,
  SAMPLE_EVIDENCES,
};

// Utility re-exports
export {
  generateIncidentId,
  generateChronology,
  routeIncident,
  isSourceStale,
  validateEvidenceType,
  validateCountryCode,
};
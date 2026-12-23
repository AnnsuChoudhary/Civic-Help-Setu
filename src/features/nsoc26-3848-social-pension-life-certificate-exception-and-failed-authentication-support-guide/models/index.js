/**
 * src/features/nsoc26-3848-social-pension-life-certificate-exception-and-failed-authentication-support-guide/models/index.js
 * 
 * Exports for the Social Pension Life-Certificate Exception and Failed-Authentication Support Guide.
 * 
 * Models:
 * - LifeCertificateCase: Main case model with full provenance tracking
 * - SourceProvenance utilities
 * - Exception type, authentication method, and payment gap models
 * - State, district, service category, and authority enums
 * - Workflow state enums and labels
 * - Confidence level enums
 * - PII sanitization helpers
 * - Staleness detection
 */

// Re-export everything from the model module as namespace
export * from './lifeCertificateModel.js';
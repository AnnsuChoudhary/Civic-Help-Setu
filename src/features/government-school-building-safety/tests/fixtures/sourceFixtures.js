/**
 * @file sourceFixtures.js
 * @description Test fixtures for source records, covering normal cases,
 * missing fields, conflicting records, stale sources, and unavailable authorities.
 * Used by unit tests for source validation and provenance evaluation.
 */

import {
  GOV_SCHOOL_AUDIT_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  DEFAULT_STALE_AFTER_DAYS,
  evaluateSourceProvenance,
  validateSourceRecord,
  mapJurisdictionToAuthority,
  getResponsibleAuthorityForDimension,
  evaluateAllDimensionFreshness,
  formatSourceForDisplay,
  generateRecordId,
  isDuplicateSource,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';
import {
  INSPECTION_DIMENSIONS,
  DIMENSION_META,
} from '../schemas/governmentSchoolBuildingSafetySchema.js';
import sourceUtils from './sourceUtils.js';

// ============ FIxture: Valid verified official source ============
export const VALID_OFFICIAL_SOURCE = {
  id: 'SRC-RTE-NORMS-2009',
  title: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009',
  authorityName: 'Ministry of Education, Government of India',
  jurisdiction: 'All India (Central Statutory Norms)',
  effectiveDate: '2010-04-01',
  reviewedAt: '2026-10-15',
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://dsel.education.gov.in/rte',
};

// ============ FIxture: Valid unverified community source ============
export const VALID_UNVERIFIED_SOURCE = {
  id: 'SRC-COMMUNITY-CHECKLIST',
  title: 'Community School Safety Checklist Forward',
  authorityName: 'Unverified Community Forward',
  jurisdiction: 'Unverified / No Official Jurisdiction',
  effectiveDate: '2026-08-01',
  reviewedAt: '2026-08-01',
  sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
  verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
  official: false,
  url: '',
};

// ============ FIxture: Source with missing required field ============
export const SOURCE_MISSING_ID = {
  title: 'Some Source',
  authorityName: 'Some Authority',
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: '2026-01-01',
  reviewedAt: '2026-01-01',
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  // id is missing - should be generated
};

// ============ FIxture: Source with invalid effective date ============
export const SOURCE_INVALID_DATE = {
  id: 'SRC-BAD-DATE',
  title: 'Source with Bad Date',
  authorityName: 'Some Authority',
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: 'not-a-date',
  reviewedAt: '2026-01-01',
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://example.com',
};

// ============ FIxture: Source with invalid URL (http instead of https) ============
export const SOURCE_INVALID_URL = {
  id: 'SRC-BAD-URL',
  title: 'Source with Bad URL',
  authorityName: 'Some Authority',
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: '2026-01-01',
  reviewedAt: '2026-01-01',
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'http://example.com', // Should be https://
};

// ============ FIxture: Source with conflicting jurisdiction ============
export const SOURCE_CONFLICTING_JURISDICTION = {
  id: 'SRC-CONFLICT-JURIS',
  title: 'Source with Conflicting Jurisdiction',
  authorityName: 'Some Authority',
  jurisdiction: 'Central',
  effectiveDate: '2026-01-01',
  reviewedAt: '2026-01-01',
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://example.com',
};

// ============ FIxture: Source that is stale (reviewed > 365 days ago) ============
export const SOURCE_STALE_400_DAYS = {
  id: 'SRC-STALE-400',
  title: 'Stale Source 400 Days',
  authorityName: 'Some Authority',
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: '2025-01-01',
  reviewedAt: '2025-01-01', // ~400+ days ago from Dec 2026
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://example.com',
};

// ============ FIxture: Source that is fresh (reviewed recently) ============
export const SOURCE_FRESH = {
  id: 'SRC-FRESH',
  title: 'Fresh Source',
  authorityName: 'Some Authority',
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: '2026-12-01',
  reviewedAt: '2026-12-20', // Very recent
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://example.com',
};

// ============ FIxture: Source with missing reviewedAt ============
export const SOURCE_MISSING_REVIEWEDAT = {
  id: 'SRC-MISSING-RA',
  title: 'Source Missing ReviewedAt',
  authorityName: 'Some Authority',
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: '2026-01-01',
  // reviewedAt is missing
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://example.com',
};

// ============ FIxture: Source with missing title ============
export const SOURCE_MISSING_TITLE = {
  id: 'SRC-MISSING-TITLE',
  authorityName: 'Some Authority',
  // title is missing
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: '2026-01-01',
  reviewedAt: '2026-01-01',
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://example.com',
};

// ============ FIxture: Source with missing authorityName ============
export const SOURCE_MISSING_AUTHORITY = {
  id: 'SRC-MISSING-AUTH',
  title: 'Source with Missing Authority',
  // authorityName is missing
  jurisdiction: 'Some Jurisdiction',
  effectiveDate: '2026-01-01',
  reviewedAt: '2026-01-01',
  sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
  verificationStatus: VERIFICATION_STATUSES.VERIFIED,
  official: true,
  url: 'https://example.com',
};

// ============ FIxture: Dimension values for a complete audit ============
export const SAMPLE_DIMENSION_VALUES = {
  classrooms: 75,
  sanitation: 60,
  drinkingWater: 70,
  electricalSafety: 80,
  fireExits: 90,
  ramps: 55,
  repairFollowUp: 40,
};

// ============ FIxture: Audit record with full data ============
export const SAMPLE_AUDIT_RECORD = {
  id: 'AUDIT-001',
  schoolId: 'UDISE-0901',
  schoolName: 'Government Primary School, Sample Block',
  inspectionDimensions: {
    ...SAMPLE_DIMENSION_VALUES,
  },
  overallReadiness: 67,
  severity: 'moderate',
  observation: 'Observed 2 classrooms without proper door locks, drinking water taps running dry, and ramp slope exceeds recommended gradient.',
  status: 'inspected',
  sourceProvenance: {
    officialTitle: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009',
    issuingAuthority: 'Ministry of Education, Government of India',
    jurisdiction: 'All India (Central Statutory Norms)',
    url: 'https://dsel.education.gov.in/rte',
    sourceType: 'verified_official',
    verificationStatus: 'verified',
    reviewedAt: '2026-10-15',
  },
  generatedAt: new Date().toISOString(),
};

// ============ FIxture: Audit record with partial data ============
export const PARTIAL_AUDIT_RECORD = {
  id: 'AUDIT-002',
  schoolId: 'UDISE-0902',
  schoolName: 'Government Upper Primary School, Sample Ward',
  inspectionDimensions: {
    classrooms: 80,
    sanitation: null,
    drinkingWater: 60,
    electricalSafety: null,
    fireExits: 90,
    ramps: null,
    repairFollowUp: null,
  },
  overallReadiness: 64,
  severity: 'advisory',
  observation: 'Classrooms and drinking water facilities in acceptable condition. Missing data for sanitation, electrical safety, and ramps.',
  status: 'reported',
  sourceProvenance: {
    officialTitle: 'Samagra Shiksha Infrastructure & UDISE+ Facility Verification Manual',
    issuingAuthority: 'Department of School Education & Literacy (DoSEL)',
    jurisdiction: 'All States & UTs (Samagra Shiksha)',
    url: 'https://samagra.education.gov.in/',
    sourceType: 'verified_official',
    verificationStatus: 'verified',
    reviewedAt: '2026-11-05',
  },
  generatedAt: new Date().toISOString(),
};

// ============ FIxture: Audit record with stale source ============
export const STALE_AUDIT_RECORD = {
  id: 'AUDIT-003',
  schoolId: 'UDISE-0903',
  schoolName: 'Government Residential School, Hill Block',
  inspectionDimensions: {
    classrooms: 50,
    sanitation: 30,
    drinkingWater: 20,
    electricalSafety: 40,
    fireExits: 60,
    ramps: 25,
    repairFollowUp: 10,
  },
  overallReadiness: 41,
  severity: 'critical',
  observation: 'Multiple critical safety issues observed. Source review is overdue.',
  status: 'acknowledged',
  sourceProvenance: {
    officialTitle: 'Illustrative State Composite School Grant Maintenance Circular (2023)',
    issuingAuthority: 'State Directorate of School Education (Illustrative Reference)',
    jurisdiction: 'State Education Department (Sample Review)',
    url: 'https://education.gov.in/',
    sourceType: 'verified_official',
    verificationStatus: 'verified',
    reviewedAt: '2024-03-15', // Over 600 days old - very stale
  },
  generatedAt: new Date().toISOString(),
};

// ============ FIxture: Audit record with unverified source ============
export const UNVERIFIED_AUDIT_RECORD = {
  id: 'AUDIT-004',
  schoolId: 'UDISE-0904',
  schoolName: 'Government Primary School, Unverified Area',
  inspectionDimensions: {
    classrooms: 0,
    sanitation: 0,
    drinkingWater: 0,
    electricalSafety: 0,
    fireExits: 0,
    ramps: 0,
    repairFollowUp: 0,
  },
  overallReadiness: 0,
  severity: 'critical',
  observation: 'No verified sources. All dimensions show 0 readiness. Requires official source verification.',
  status: 'reported',
  sourceProvenance: {
    officialTitle: 'Unverified Community Chat Forward - "Instant School Fine & Suspension Template"',
    issuingAuthority: 'Unverified Community Forward (Not Official)',
    jurisdiction: 'Unverified / No Official Jurisdiction',
    url: '',
    sourceType: 'unverified_community',
    verificationStatus: 'unverified',
    reviewedAt: '2026-08-01',
  },
  generatedAt: new Date().toISOString(),
};

// ============ FIxture: Dimension entry validation ============
export const VALID_DIMENSION_ENTRY = {
  dimension: 'classrooms',
  value: 75,
  observation: 'Two classrooms have broken windows and insufficient natural lighting.',
};

export const DIMENSION_ENTRY_MISSING_DIMENSION = {
  value: 75,
  observation: 'Observation text.',
};

export const DIMENSION_ENTRY_INVALID_DIMENSION = {
  dimension: 'invalid_dimension',
  value: 75,
  observation: 'Observation text.',
};

export const DIMENSION_ENTRY_INVALID_VALUE = {
  dimension: 'classrooms',
  value: 150, // Outside 0-100 range
  observation: 'Observation text.',
};

export const DIMENSION_ENTRY_INVALID_VALUE_NEGATIVE = {
  dimension: 'classrooms',
  value: -5, // Outside 0-100 range
  observation: 'Observation text.',
};

// ============ FIxture: Complaint channel valid/invalid ============
export const VALID_COMPLAINT_CHANNEL = {
  id: 'CH-SANITATION-DISTRICT',
  name: 'District Water & Sanitation Authority',
  tier: 'Tier 2 • District Water & Sanitation',
  jurisdiction: 'district',
  whenToUse: 'Report sanitation shortfalls below RTE norms.',
  requiredEvidence: 'Count of non-functional units and SMC resolution request.',
  expectedResponseWindow: '15–30 days',
  portalUrl: 'https://samagra.education.gov.in/',
};

export const INVALID_COMPLAINT_CHANNEL_MISSING_JURISDICTION = {
  id: 'CH-MISSING-JURIS',
  name: 'Some Channel',
  tier: 'Tier 1',
  // jurisdiction missing
  whenToUse: 'Some whenToUse',
  requiredEvidence: 'Some requiredEvidence',
  expectedResponseWindow: 'Some window',
  portalUrl: 'https://example.com',
};

export const INVALID_COMPLAINT_CHANNEL_BAD_URL = {
  id: 'CH-BAD-URL',
  name: 'Some Channel',
  tier: 'Tier 1',
  jurisdiction: 'district',
  whenToUse: 'Some whenToUse',
  requiredEvidence: 'Some requiredEvidence',
  expectedResponseWindow: 'Some window',
  portalUrl: 'http://example.com', // Should be https://
};

// ============ FIxture: Audit status lifecycle ============
export const AUDIT_STATUS_FIXTURES = {
  [AUDIT_STATUSES.REPORTED]: { label: 'Audit Submitted', nextAllowed: [AUDIT_STATUSES.ACKNOWLEDGED, AUDIT_STATUSES.TRANSFERRED] },
  [AUDIT_STATUSES.ACKNOWLEDGED]: { label: 'Acknowledged by Authority', nextAllowed: [AUDIT_STATUSES.INSPECTION_SCHEDULED, AUDIT_STATUSES.INSPECTED, AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED, AUDIT_STATUSES.TRANSFERRED] },
  [AUDIT_STATUSES.INSPECTION_SCHEDULED]: { label: 'Field Inspection Scheduled', nextAllowed: [AUDIT_STATUSES.INSPECTED, AUDIT_STATUSES.TRANSFERRED] },
  [AUDIT_STATUSES.INSPECTED]: { label: 'Site Inspection Completed', nextAllowed: [AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED, AUDIT_STATUSES.RESOLVED, AUDIT_STATUSES.TRANSFERRED] },
  [AUDIT_STATUSES.INTERIM_MEASURE_IMPLEMENTED]: { label: 'Interim Safety Measure Implemented', nextAllowed: [AUDIT_STATUSES.RESOLVED, AUDIT_STATUSES.INSPECTION_SCHEDULED] },
  [AUDIT_STATUSES.RESOLVED]: { label: 'Permanently Resolved', nextAllowed: [AUDIT_STATUSES.REPORTED] },
  [AUDIT_STATUSES.TRANSFERRED]: { label: 'Jurisdiction Transferred', nextAllowed: [AUDIT_STATUSES.ACKNOWLEDGED] },
};

// ============ FIxture: Record ID generation ============
export const RECORD_ID_FIXTURES = {
  // Source with stable ID should use that ID
  sourceWithId: { id: 'EXISTING-001', title: 'Test', authorityName: 'Test', jurisdiction: 'Test', effectiveDate: '2026-01-01' },
  // Source without ID should generate one
  sourceWithoutId: { title: 'Test', authorityName: 'Test', jurisdiction: 'Test', effectiveDate: '2026-01-01' },
};

// ============ FIxture: Duplicate source detection ============
export const DUPLICATE_SOURCE_FIXTURES = {
  sameTitleJurisdictionDate: {
    newSource: {
      title: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009',
      authorityName: 'Ministry of Education, Government of India',
      jurisdiction: 'All India (Central Statutory Norms)',
      effectiveDate: '2010-04-01',
    },
    existingSources: [
      {
        id: 'SRC-RTE-NORMS-2009',
        title: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009',
        authorityName: 'Ministry of Education, Government of India',
        jurisdiction: 'All India (Central Statutory Norms)',
        effectiveDate: '2010-04-01',
      },
    ],
  },
  differentTitle: {
    newSource: {
      title: 'Different Source Title',
      authorityName: 'Different Authority',
      jurisdiction: 'Different Jurisdiction',
      effectiveDate: '2026-01-01',
    },
    existingSources: [
      {
        id: 'SRC-RTE-NORMS-2009',
        title: 'Right of Children to Free and Compulsory Education (RTE) Act, 2009',
        authorityName: 'Ministry of Education, Government of India',
        jurisdiction: 'All India (Central Statutory Norms)',
        effectiveDate: '2010-04-01',
      },
    ],
  },
};

export default {
  VALID_OFFICIAL_SOURCE,
  VALID_UNVERIFIED_SOURCE,
  SOURCE_MISSING_ID,
  SOURCE_INVALID_DATE,
  SOURCE_INVALID_URL,
  SOURCE_CONFLICTING_JURISDICTION,
  SOURCE_STALE_400_DAYS,
  SOURCE_FRESH,
  SOURCE_MISSING_REVIEWEDAT,
  SOURCE_MISSING_TITLE,
  SOURCE_MISSING_AUTHORITY,
  SAMPLE_DIMENSION_VALUES,
  SAMPLE_AUDIT_RECORD,
  PARTIAL_AUDIT_RECORD,
  STALE_AUDIT_RECORD,
  UNVERIFIED_AUDIT_RECORD,
  VALID_DIMENSION_ENTRY,
  DIMENSION_ENTRY_MISSING_DIMENSION,
  DIMENSION_ENTRY_INVALID_DIMENSION,
  DIMENSION_ENTRY_INVALID_VALUE,
  DIMENSION_ENTRY_INVALID_VALUE_NEGATIVE,
  VALID_COMPLAINT_CHANNEL,
  INVALID_COMPLAINT_CHANNEL_MISSING_JURISDICTION,
  INVALID_COMPLAINT_CHANNEL_BAD_URL,
  AUDIT_STATUS_FIXTURES,
  RECORD_ID_FIXTURES,
  DUPLICATE_SOURCE_FIXTURES,
};
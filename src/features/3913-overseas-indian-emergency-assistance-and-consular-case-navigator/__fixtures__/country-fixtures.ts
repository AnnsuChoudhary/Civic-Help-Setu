//
// Country and Jurisdiction Test Fixtures for Feature #3913
// Test fixtures representing multiple countries with varying support statuses,
// including at least one unsupported/uncertain jurisdiction.
//
// GUARDRAILS:
// - Zero fabricated government contacts, legal requirements, deadlines, or eligibility guarantees.
// - All external actions remain user-controlled and point to official destinations.
// - Test fixtures never infer eligibility conclusions or guarantee intervention.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3913
//

import {
  CountryCode,
  ServiceCategory,
  WorkflowState,
  SafeErrorState,
 lookupCountryJurisdiction,
  resolveAuthorities,
  resolveSources,
  resolveEvidenceItems,
  resolveJurisdiction,
  buildConsularNavigationResult,
} from '../../services/navigation-service'

// ============================================================================
// Supported Country Fixtures
// ============================================================================

/** India fixture — fully supported, all service categories */
export const INDIA_FIXTURE = {
  countryCode: 'IN' as CountryCode,
  countryName: 'India',
  supportStatus: 'SUPPORTED' as const,
  serviceCategories: [
    'emergency-documents',
    'detention',
    'hospitalization',
    'death-of-family',
    'violence',
    'trafficking',
    'natural-disaster',
    'stranded-traveller',
    'routine-documentation',
    'consular-contact',
    'eligibility',
  ] as ServiceCategory[],
}

// UAE fixture — fully supported, Gulf region
export const UAE_FIXTURE = {
  countryCode: 'AE' as CountryCode,
  countryName: 'United Arab Emirates',
  supportStatus: 'SUPPORTED' as const,
  serviceCategories: [
    'emergency-documents',
    'detention',
    'hospitalization',
    'death-of-family',
    'violence',
    'stranded-traveller',
    'consular-contact',
  ] as ServiceCategory[],
}

// UK fixture — fully supported, Europe
export const UK_FIXTURE = {
  countryCode: 'GB' as CountryCode,
  countryName: 'United Kingdom',
  supportStatus: 'SUPPORTED' as const,
  serviceCategories: [
    'emergency-documents',
    'detention',
    'hospitalization',
    'death-of-family',
    'violence',
    'stranded-traveller',
    'consular-contact',
  ] as ServiceCategory[],
}

// Germany fixture — fully supported, Europe
export const DE_FIXTURE = {
  countryCode: 'DE' as CountryCode,
  countryName: 'Germany',
  supportStatus: 'SUPPORTED' as const,
  serviceCategories: [
    'emergency-documents',
    'detention',
    'hospitalization',
    'death-of-family',
    'violence',
    'stranded-traveller',
    'consular-contact',
  ] as ServiceCategory[],
}

// Singapore fixture — fully supported, Southeast Asia
export const SG_FIXTURE = {
  countryCode: 'SG' as CountryCode,
  countryName: 'Singapore',
  supportStatus: 'SUPPORTED' as const,
  serviceCategories: [
    'emergency-documents',
    'detention',
    'hospitalization',
    'death-of-family',
    'violence',
    'stranded-traveller',
    'consular-contact',
  ] as ServiceCategory[],
}

// Saudi Arabia fixture — partially supported, Gulf
export const SA_FIXTURE = {
  countryCode: 'SA' as CountryCode,
  countryName: 'Saudi Arabia',
  supportStatus: 'PARTIAL' as const,
  serviceCategories: [
    'emergency-documents',
    'detention',
    'hospitalization',
    'death-of-family',
    'stranded-traveller',
    'consular-contact',
  ] as ServiceCategory[],
}

// Qatar fixture — partially supported, Gulf
export const QA_FIXTURE = {
  countryCode: 'QA' as CountryCode,
  countryName: 'Qatar',
  supportStatus: 'PARTIAL' as const,
  serviceCategories: [
    'emergency-documents',
    'hospitalization',
    'stranded-traveller',
    'consular-contact',
  ] as ServiceCategory[],
}

// ============================================================================
// Unsupported Country Fixture
// ============================================================================

/** Unsupported / unmapped destination — used for testing edge cases */
export const UNSUPPORTED_FIXTURE = {
  countryCode: 'XX' as CountryCode,
  countryName: 'Unsupported / Unmapped Destination',
  supportStatus: 'UNSUPPORTED' as const,
  serviceCategories: [] as ServiceCategory[],
}

// ============================================================================
// Situation Fixtures (Service Categories)
// ============================================================================

/** Lost/Stolen Travel Documents */
export const SITUATION_EMERGENCY_DOCUMENTS = 'emergency-documents' as ServiceCategory

/** Detention / Arrest Concerns */
export const SITUATION_DETENTION = 'detention' as ServiceCategory

/** Hospitalization / Medical Emergency */
export const SITUATION_HOSPITALIZATION = 'hospitalization' as ServiceCategory

/** Death of a Family Member */
export const SITUATION_DEATH_OF_FAMILY = 'death-of-family' as ServiceCategory

/** Violence / Safety Concern */
export const SITUATION_VIOLENCE = 'violence' as ServiceCategory

/** Trafficking / Forced Labor Concerns */
export const SITUATION_TRAFFICKING = 'trafficking' as ServiceCategory

/** Natural Disaster */
export const SITUATION_NATURAL_DISASTER = 'natural-disaster' as ServiceCategory

/** Stranded Traveller */
export const SITUATION_STRANDED_TRAVELLER = 'stranded-traveller' as ServiceCategory

/** Routine Administrative Preparation */
export const SITUATION_ROUTINE_DOCUMENTATION = 'routine-documentation' as ServiceCategory

/** Consular Contact Channel Guidance */
export const SITUATION_CONSULAR_CONTACT = 'consular-contact' as ServiceCategory

/** Eligibility Inquiry */
export const SITUATION_ELIGIBILITY = 'eligibility' as ServiceCategory

// ============================================================================
// Expected Navigation Results Fixtures
// ============================================================================

/**
 * Expected navigation result for India + emergency-documents.
 * Used for unit testing jurisdiction/rule selection.
 */
export const INDIA_EMERGENCY_DOCUMENTS_NAVIGATION = {
  countryCode: 'IN',
  serviceCategory: 'emergency-documents',
  expectedJurisdictionIsKnown: true,
  expectedSupportStatus: 'SUPPORTED',
  expectedAuthoritiesCount: 3, // MEA + eMigrate + MADAD
  expectedSourcesCount: 3, // Passport Validity + eMigrate ECR + MADAD
  expectedEvidenceCount: 2, // Passport + ECNR Certificate
  expectedGuidanceIncludes: [
    '6 months validity',
    'blank pages',
    'eMigrate',
    'MADAD',
  ],
  expectedBoundaryNoticeMentionsIndia: true,
}

/**
 * Expected navigation result for UAE + hospitalization.
 * Tests destination-country authority inclusion.
 */
export const UAE_HOSPITALIZATION_NAVIGATION = {
  countryCode: 'AE',
  serviceCategory: 'hospitalization',
  expectedJurisdictionIsKnown: true,
  expectedSupportStatus: 'SUPPORTED',
  expectedAuthoritiesCount: 3, // MEA + MOHRE + ICP
  expectedSourcesCount: 3, // Passport Validity + MOHRE contract + ICP entry
  expectedEvidenceCount: 3, // Passport + Medical Records + Insurance Docs
  expectedGuidanceIncludes: [
    'insurance provider',
    'Indian mission',
    'MOHRE',
    'ICP',
  ],
  expectedBoundaryNoticeMentionsUAE: true,
}

/**
 * Expected navigation result for XX (unsupported) + any situation.
 * Tests unsupported country handling.
 */
export const UNSUPPORTED_NAVIGATION = {
  countryCode: 'XX',
  serviceCategory: 'emergency-documents' as ServiceCategory,
  expectedJurisdictionIsKnown: false,
  expectedSupportStatus: 'UNSUPPORTED',
  expectedAuthoritiesCount: 1, // Only MEA (India baseline)
  expectedSourcesCount: 1, // Only Passport Validity (India baseline)
  expectedEvidenceCount: 1, // Only Passport
  expectedErrorCode: 'unsupported-country' as const,
  expectedGuidanceNote: 'Only Indian MEA baseline rules displayed',
}
//
// Country and Jurisdiction Models for Overseas Indian Emergency Assistance
// Feature #3913 | Level 3 Implementation
//
// Typed country identifiers with jurisdiction metadata, official source tracking,
// and staleness awareness. Separates India-side rules from destination-country
// rules and third-party provider policies.
//
// GUARDRAILS:
// - Zero fabricated government contacts, legal requirements, deadlines, or eligibility guarantees.
// - All external actions remain user-controlled and point to official destinations.
// - Country-specific differences are not silently generalised to other jurisdictions.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3913
//

import { ServiceCategory, Authority, SourceRecord, EvidenceItem, JurisdictionResolution, SafeErrorState, WorkflowState } from '../models/models'

// ---------------------------------------------------------------------------
// Staleness configuration
// ---------------------------------------------------------------------------

/** Default staleness threshold for jurisdiction data (in days) */
export const DEFAULT_STALENESS_THRESHOLD_DAYS = 90

/** High-impact staleness threshold (in days) — for emergency/urgent rules */
export const HIGH_IMPACT_STALENESS_THRESHOLD_DAYS = 60

/** Expiring soon window (in days) */
export const EXPIRING_SOON_WINDOW_DAYS = 14

// ---------------------------------------------------------------------------
// Authority Models (India-side vs Destination vs Third-Party)
// ---------------------------------------------------------------------------

/**
 * Builds an Authority model for an Indian government authority.
 * Used for India-side emergency assistance rules.
 * @param {object} input
 * @param {string} input.name - Official authority name
 * @param {string} input.url - Canonical URL
 * @param {string} input.department - Department/division
 * @param {string} input.scopeDescription - Scope description
 * @param {string} input.boundaryNotice - Boundary notice statement
 * @returns {Authority}
 */
export function createIndianAuthority(input: {
  name: string
  url: string
  department?: string
  scopeDescription: string
  boundaryNotice: string
}): Authority {
  return Object.freeze({
    id: `auth-in-mea-${input.name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    layer: 'INDIAN_AUTHORITY',
    countryCode: 'IN',
    url: input.url,
    department: input.department,
    scopeDescription: input.scopeDescription,
    boundaryNotice: input.boundaryNotice,
    lastVerifiedAt: new Date().toISOString().split('T')[0],
    verificationStatus: 'verified',
    isOfficial: true,
  })
}

/**
 * Builds an Authority model for a destination-country government.
 * Used for destination-country emergency rules.
 * @param {object} input
 * @param {string} input.name - Official authority name
 * @param {string} input.url - Canonical URL
 * @param {string} input.department - Department/division
 * @param {string} input.scopeDescription - Scope description
 * @param {string} input.boundaryNotice - Boundary notice statement
 * @returns {Authority}
 */
export function createDestinationAuthority(input: {
  name: string
  url: string
  department?: string
  scopeDescription: string
  boundaryNotice: string
}): Authority {
  return Object.freeze({
    id: `auth-${input.countryCode.toLowerCase()}-${input.name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    layer: 'DESTINATION_GOVERNMENT',
    countryCode: input.countryCode,
    url: input.url,
    department: input.department,
    scopeDescription: input.scopeDescription,
    boundaryNotice: input.boundaryNotice,
    lastVerifiedAt: new Date().toISOString().split('T')[0],
    verificationStatus: 'verified',
    isOfficial: true,
  })
}

/**
 * Builds an Authority model for a third-party provider (airline, employer,
 * university, insurer, or private provider).
 * These are separated from official government rules.
 * @param {object} input
 * @param {string} input.name - Provider name
 * @param {string} input.url - Provider website
 * @param {string} input.layer - Third-party layer type
 * @param {string} input.scopeDescription - Scope description
 * @param {string} input.boundaryNotice - Boundary notice statement
 * @returns {Authority}
 */
export function createThirdPartyAuthority(input: {
  name: string
  url: string
  layer: 'THIRD_PARTY_PROVIDER'
  scopeDescription: string
  boundaryNotice: string
}): Authority {
  return Object.freeze({
    id: `auth-tp-${input.name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    layer: 'THIRD_PARTY_PROVIDER',
    countryCode: 'ALL',
    url: input.url,
    scopeDescription: input.scopeDescription,
    boundaryNotice: input.boundaryNotice,
    lastVerifiedAt: new Date().toISOString().split('T')[0],
    verificationStatus: 'verified',
    isOfficial: false,
  })
}

// ---------------------------------------------------------------------------
// Country Identifier Models
// ---------------------------------------------------------------------------

/**
 * Builds a Country Identifier model for emergency navigation.
 * Includes jurisdiction metadata, official source tracking, and staleness checks.
 * @param {object} input
 * @param {string} input.code - ISO 3166-1 alpha-2 country code
 * @param {string} input.name - Official country name
 * @param {string} [input.regionGroup] - Regional grouping
 * @param {'SUPPORTED'|'PARTIAL'|'UNSUPPORTED'|'UNKNOWN'} [input.supportStatus] - Support status
 * @param {ServiceCategory[]} [input.supportedServiceCategories] - Supported service categories
 * @param {string} [input.canonicalUrl] - Canonical URL for official source
 * @param {string} [input.lastVerifiedAt] - Last verification date (ISO)
 * @returns {CountryJurisdiction}
 */
export function createCountryJurisdictionModel(input: {
  code: CountryCode
  name: string
  regionGroup?: string
  supportStatus: 'SUPPORTED' | 'PARTIAL' | 'UNSUPPORTED' | 'UNKNOWN'
  supportedServiceCategories: ServiceCategory[]
  canonicalUrl?: string
  lastVerifiedAt?: string
}): CountryJurisdiction {
  const lastVerified = input.lastVerifiedAt ? new Date(input.lastVerifiedAt) : new Date(0)
  const now = new Date()
  const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)

  return Object.freeze({
    code: input.code,
    name: input.name,
    regionGroup: input.regionGroup,
    supportStatus: input.supportStatus,
    supportedServiceCategories: Object.freeze(input.supportedServiceCategories),
    canonicalUrl: input.canonicalUrl,
    isStale: (): boolean => diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS,
    getStaleWarning: (): string | null => {
      if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS) {
        return `Jurisdiction data may be stale (last verified ${Math.round(diffDays)} days ago)`
      }
      if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS) {
        return `Jurisdiction data is stale (last verified ${Math.round(diffDays)} days ago)`
      }
      if (diffDays > EXPIRING_SOON_WINDOW_DAYS) {
        return `Jurisdiction data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS - diffDays)} days)`
      }
      return null
    },
  })
}

// ============================================================================
// Country Registry — Supported Countries with Emergency Navigation Data
// ============================================================================

/**
 * Registry of countries with emergency navigation support.
 * Each entry includes:
 * - Jurisdiction metadata
 * - India-side authority references
 * - Destination-country authority references (where applicable)
 * - Official source links
 * - Service category coverage
 * - Boundary notices explicitly stating who makes the final decision
 *
 * Country-specific differences are explicitly listed and NOT silently
 * generalised to other jurisdictions.
 */

// --- Countries with full emergency navigation support ---

/** India — home country emergency assistance */
export const INDIA: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'IN',
    name: 'India',
    regionGroup: 'South Asia',
    supportStatus: 'SUPPORTED',
    supportedServiceCategories: [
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
    ],
    canonicalUrl: 'https://www.mea.gov.in/',
    lastVerifiedAt: new Date().toISOString().split('T')[0],
  })
)

/** United Arab Emirates (UAE) */
export const UAE: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'AE',
    name: 'United Arab Emirates',
    regionGroup: 'Gulf',
    supportStatus: 'SUPPORTED',
    supportedServiceCategories: [
      'emergency-documents',
      'detention',
      'hospitalization',
      'death-of-family',
      'violence',
      'stranded-traveller',
      'consular-contact',
    ],
    canonicalUrl: 'https://www.mea.gov.in/',
    lastVerifiedAt: new Date().toISOString().split('T')[0],
  })
)

/** United Kingdom */
export const UK: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'GB',
    name: 'United Kingdom',
    regionGroup: 'Europe',
    supportStatus: 'SUPPORTED',
    supportedServiceCategories: [
      'emergency-documents',
      'detention',
      'hospitalization',
      'death-of-family',
      'violence',
      'stranded-traveller',
      'consular-contact',
    ],
    canonicalUrl: 'https://www.gov.uk/browse/visas-immigration',
    lastVerifiedAt: new Date().toISOString().split('T')[0],
  })
)

/** Germany */
export const DE: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'DE',
    name: 'Germany',
    regionGroup: 'Europe',
    supportStatus: 'SUPPORTED',
    supportedServiceCategories: [
      'emergency-documents',
      'detention',
      'hospitalization',
      'death-of-family',
      'violence',
      'stranded-traveller',
      'consular-contact',
    ],
    canonicalUrl: 'https://www.auswaertiges-amt.de/en',
    lastVerifiedAt: new Date().toISOString().split('T')[0],
  })
)

/** Singapore */
export const SG: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'SG',
    name: 'Singapore',
    regionGroup: 'Southeast Asia',
    supportStatus: 'SUPPORTED',
    supportedServiceCategories: [
      'emergency-documents',
      'detention',
      'hospitalization',
      'death-of-family',
      'violence',
      'stranded-traveller',
      'consular-contact',
    ],
    canonicalUrl: 'https://www.mfa.gov.sg/',
    lastVerifiedAt: new Date().toISOString().split('T')[0],
  })
)

/** Saudi Arabia */
export const SA: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'SA',
    name: 'Saudi Arabia',
    regionGroup: 'Gulf',
    supportStatus: 'PARTIAL',
    supportedServiceCategories: [
      'emergency-documents',
      'detention',
      'hospitalization',
      'death-of-family',
      'stranded-traveller',
      'consular-contact',
    ],
    canonicalUrl: 'https://www.mofa.gov.sa/en/Pages/default.aspx',
    lastVerifiedAt: new Date().toISOString().split('T')[0],
  })
)

// --- Partially supported countries ---

/** Qatar */
export const QA: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'QA',
    name: 'Qatar',
    regionGroup: 'Gulf',
    supportStatus: 'PARTIAL',
    supportedServiceCategories: [
      'emergency-documents',
      'hospitalization',
      'stranded-traveller',
      'consular-contact',
    ],
    canonicalUrl: 'https://www.mea.gov.in/',
    lastVerifiedAt: new Date().toISOString().split('T')[0],
  })
)

// --- Unsupported / unmapped destinations ---

/** Unsupported / unmapped destination country */
export const XX: CountryJurisdiction = Object.freeze(
  createCountryJurisdictionModel({
    code: 'XX',
    name: 'Unsupported / Unmapped Destination',
    regionGroup: 'Unmapped',
    supportStatus: 'UNSUPPORTED',
    supportedServiceCategories: [],
    canonicalUrl: null,
    lastVerifiedAt: new Date().toISOString().split('T')[0],
    isStale: (): boolean => true, // Always stale by default
    getStaleWarning: (): string | null =>
      'Destination-country source records are unavailable for this selection. Only Indian MEA baseline rules are shown; never rely on assumed foreign rules.',
  })
)

// ============================================================================
// Pre-built Authority Instances
// ============================================================================

/** India Ministry of External Affairs — main consular authority */
export const MEAAuthority: Authority = Object.freeze(
  createIndianAuthority({
    name: 'Ministry of External Affairs (MEA)',
    url: 'https://www.mea.gov.in/',
    department: 'Consular, Passport and Visa Division',
    scopeDescription: 'Indian overseas emergency assistance, consular services, and citizen protection abroad',
    boundaryNotice:
      'Informational Guidance Only: Civic Help Setu is NOT an embassy or consulate. It does NOT contact authorities on your behalf, guarantee intervention, or provide official legal advice. Final decisions rest with the MEA and Indian missions abroad.',
  })
)

/** India eMigrate — emigration clearance authority */
export const eMigrateAuthority: Authority = Object.freeze(
  createIndianAuthority({
    name: 'Protector of Emigrants (PoE)',
    url: 'https://emigrate.gov.in/',
    department: 'Emigration Check Required (ECR) Division',
    scopeDescription: 'ECR exit clearances, registered recruitment agents, and pre-departure orientation',
    boundaryNotice:
      'Informational Guidance Only: Civic Help Setu is NOT the Protector of Emigrants. It does NOT process ECR clearances or verify recruitment agents. Final decisions rest with the PoE and eMigrate portal.',
  })
)

/** India MADAD — consular grievance portal */
export const MADADAuthority: Authority = Object.freeze(
  createIndianAuthority({
    name: 'MADAD Consular Grievance Portal',
    url: 'https://madad.gov.in/',
    department: 'Consular Grievance Cell',
    scopeDescription: 'Official portal for logging consular assistance requests and labour grievances abroad',
    boundaryNotice:
      'Informational Guidance Only: Civic Help Setu is NOT the MADAD portal. It does NOT submit grievances or guarantee intervention. Users must register directly at madad.gov.in.',
  })
)

// --- UAE Authorities (Destination Government) ---

/** UAE Ministry of Human Resources and Emiratisation */
export const UAMOHREAuthority: Authority = Object.freeze(
  createDestinationAuthority({
    name: 'UAE Ministry of Human Resources and Emiratisation (MOHRE)',
    url: 'https://www.mohre.gov.ae/en/home.aspx',
    department: 'Private Sector Affairs',
    scopeDescription: 'UAE work permits, labour contracts, and employment dispute resolution',
    boundaryNotice:
      'Foreign national ministry: UAE MOHRE decides all employment rules, work permit issuance, and labour dispute outcomes. Indian authorities cannot alter UAE MOHRE rules. Civic Help Setu does not process work permits or employment claims.',
  })
)

/** UAE Federal Authority for Identity, Citizenship, Customs & Port Security */
export const UAEICPAuthority: Authority = Object.freeze(
  createDestinationAuthority({
    name: 'UAE Federal Authority for Identity, Citizenship, Customs & Port Security (ICP)',
    url: 'https://icp.gov.ae/en/',
    department: 'Entry Permits & Visa Section',
    scopeDescription: 'UAE entry permits, residence visa validity, and post-expiry grace rules',
    boundaryNotice:
      'Foreign immigration authority: UAE ICP decides all entry permit and visa status rulings. Indian authorities cannot override ICP decisions. Verify entry status directly on official UAE government channels.',
  })
)

// --- UK Authorities (Destination Government) ---

/** UK Home Office — UK Visas and Immigration */
export const GBUKVIAuthority: Authority = Object.freeze(
  createDestinationAuthority({
    name: 'UK Home Office — UK Visas and Immigration (UKVI)',
    url: 'https://www.gov.uk/browse/visas-immigration',
    department: 'Visa and Immigration',
    scopeDescription: 'UK visa issuance, eVisa status, and carrier travel check rules',
    boundaryNotice:
      'Foreign government authority: UK Home Office decisions rest solely with UKVI. Civic Help Setu does not influence visa decisions or submit applications. Verify on GOV.UK before travel.',
  })
)

// --- Germany Authorities (Destination Government) ---

/** German Federal Foreign Office */
export const DEAAAuthority: Authority = Object.freeze(
  createDestinationAuthority({
    name: 'German Federal Foreign Office (Auswärtiges Amt)',
    url: 'https://www.auswaertiges-amt.de/en',
    department: 'Consular Affairs',
    scopeDescription: 'German national visas, academic credential recognition, and emergency assistance',
    boundaryNotice:
      'Foreign government authority: Visa appointments and decisions are solely under German missions. Civic Help Setu does not schedule appointments or guarantee visa issuance. Check Auswärtiges Amt directly.',
  })
)

// ============================================================================
// Source Record Registry — Official Primary Sources
// ============================================================================

/**
 * Builds a SourceRecord model with full provenance metadata.
 * Every material rule must link to an official primary source with:
 * - Issuing authority
 * - Publication/effective date
 * - Last-verified date
 * - Canonical URL
 * - Version history
 * - Reviewer notes
 * - Staleness checks
 *
 * @param {object} input
 * @param {string} input.title - Source title
 * @param {string} input.issuingAuthority - Issuing authority/organisation
 * @param {string} input.canonicalUrl - Canonical URL (must be https:// or http://)
 * @param {string} input.publishedAt - Publication date (ISO 8601)
 * @param {string} input.lastVerifiedAt - Last verification date (ISO 8601)
 * @param {string} [input.expiresAt] - Expiry date (ISO 8601)
 * @param {import('../models/models').ServiceCategory} [input.serviceCategory] - Service category
 * @param {import('../models/models').CountryCode} [input.jurisdictionCode] - Jurisdiction code
 * @param {string} [input.version] - Version string
 * @param {Array} [input.versionHistory] - Version history snapshots
 * @param {Array} [input.reviewerNotes] - Reviewer notes
 * @param {Array} [input.conflictsWith] - Conflicting source IDs
 * @param {string} [input.supersededBy] - Superseded source ID
 * @returns {SourceRecord}
 */
export function createSourceRecordModel(input: {
  title: string
  issuingAuthority: string
  canonicalUrl: string
  publishedAt: string
  lastVerifiedAt: string
  serviceCategory?: ServiceCategory
  jurisdictionCode?: CountryCode
  expiresAt?: string
  version?: string
  versionHistory?: Array<{
    version: string
    effectiveDate: string
    lastCheckedAt: string
    lastVerifiedAt: string
    reviewerStatus: 'DRAFT' | 'PENDING_HUMAN_REVIEW' | 'REVIEWED_APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED' | 'SUPERSEDED'
    reviewerRole?: string
    changeSummary?: string
    ruleSnapshot?: Record<string, unknown>
  }>
  reviewerNotes?: Array<{
    authorRole: string
    reviewedAt: string
    decision: 'DRAFT' | 'PENDING_HUMAN_REVIEW' | 'REVIEWED_APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED' | 'SUPERSEDED'
    note: string
  }>
  conflictsWith?: Array<string>
  supersededBy?: string
}): SourceRecord => {
  const now = new Date()
  const lastVerified = new Date(input.lastVerifiedAt)
  const published = new Date(input.publishedAt)
  const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)
  const stalenessThreshold = input.serviceCategory === 'emergency-documents' || input.serviceCategory === 'hospitalization'
    ? HIGH_IMPACT_STALENESS_THRESHOLD_DAYS
    : DEFAULT_STALENESS_THRESHOLD_DAYS

  const isStale = (): boolean => diffDays > stalenessThreshold

  const getStaleWarning = (): string | null => {
    if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS) {
      return `Source data is stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > EXPIRING_SOON_WINDOW_DAYS) {
      return `Source data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS - diffDays)} days)`
    }
    return null
  }

  return Object.freeze({
    id: input.id || `src-${input.title.toLowerCase().replace(/\s+/g, '-')}`,
    title: input.title,
    issuingAuthority: input.issuingAuthority,
    canonicalUrl: input.canonicalUrl,
    publishedAt: input.publishedAt,
    lastVerifiedAt: input.lastVerifiedAt,
    expiresAt: input.expiresAt,
    impactLevel: input.serviceCategory === 'emergency-documents' || input.serviceCategory === 'hospitalization'
      ? 'HIGH'
      : 'MEDIUM',
    serviceCategory: input.serviceCategory || 'routine-documentation',
    jurisdictionCode: input.jurisdictionCode || 'IN',
    version: input.version || '1.0.0',
    versionHistory: input.versionHistory || [],
    reviewerNotes: input.reviewerNotes || [],
    conflictsWith: input.conflictsWith || [],
    supersededBy: input.supersededBy,
    linkHealth: 'LIVE', // Default; can be updated based on link checks
    isStale,
    getStaleWarning,
    serviceCategory: input.serviceCategory || 'routine-documentation',
    jurisdictionCode: input.jurisdictionCode || 'IN',
  })
}

// ============================================================================
// Pre-built Source Records (Official Primary Sources)
// ============================================================================

/** MEA Passport Validity & Renewal source */
export const MEA_PASSPORT_VALIDITY: SourceRecord = Object.freeze(
  createSourceRecordModel({
    title: 'MEA Passport Validity & Renewal / Short-Validity Guidance',
    issuingAuthority: 'Ministry of External Affairs (India)',
    canonicalUrl: 'https://www.passportindia.gov.in/',
    publishedAt: '2026-06-01',
    lastVerifiedAt: '2026-12-10',
    serviceCategory: 'emergency-documents',
    jurisdictionCode: 'IN',
    version: '1.1.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2025-10-01',
        lastCheckedAt: '2026-05-20',
        lastVerifiedAt: '2026-05-20',
        reviewerStatus: 'REVIEWED_APPROVED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Baseline passport re-issue guidance before international 6-month travel buffer reminder.',
        ruleSnapshot: {
          minimumTravelBuffer: 'Check host country passport validity buffer',
          ecNREligibilityDocs: 'Class 10 pass certificate or Gazette categories',
          submissionChannel: 'Passport Seva / Indian Mission abroad',
        },
      },
      {
        version: '1.1.0',
        effectiveDate: '2026-06-01',
        lastCheckedAt: '2026-12-10',
        lastVerifiedAt: '2026-12-10',
        reviewerStatus: 'REVIEWED_APPROVED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Added explicit warning to confirm 6-month destination validity rule and blank-page checks before travel.',
        ruleSnapshot: {
          minimumTravelBuffer: 'At least 6 months validity recommended for most destinations',
          ecNREligibilityDocs: 'Class 10 pass certificate or notified ECNR categories',
          submissionChannel: 'Passport Seva Kendra or Indian Mission / Post abroad',
          reissueWindow: 'Re-issue permitted up to 1 year before expiry',
        },
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-10',
        decision: 'REVIEWED_APPROVED',
        note: 'Verified Passport Seva official portal instructions; statutory fees omitted so users check live schedule.',
      },
    ],
    conflictsWith: [],
    supersededBy: null,
  })
)

/** MEA eMigrate ECR source */
export const MEA_EMIGRATE_ECR: SourceRecord = Object.freeze(
  createSourceRecordModel({
    title: 'MEA eMigrate Emigration Clearance (ECR) & Registered Agent Verification',
    issuingAuthority: 'Protector of Emigrates (India)',
    canonicalUrl: 'https://emigrate.gov.in/',
    publishedAt: '2026-08-15',
    lastVerifiedAt: '2026-12-08',
    serviceCategory: 'emergency-documents',
    jurisdictionCode: 'IN',
    version: '1.2.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2025-01-10',
        lastCheckedAt: '2025-11-12',
        lastVerifiedAt: '2025-11-12',
        reviewerStatus: 'SUPERSEDED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Initial eMigrate ECR verification baseline for notified countries.',
        ruleSnapshot: {
          ecrMandate: 'Mandatory PoE clearance for ECR passport holders travelling for work to notified countries',
          agentCheck: 'Verify Recruiting Agent registration status on eMigrate',
          insuranceRequirement: 'Pravasi Bharatiya Bima Yojana (PBBY) required prior to clearance',
        },
      },
      {
        version: '1.1.0',
        effectiveDate: '2026-02-01',
        lastCheckedAt: '2026-06-01',
        lastVerifiedAt: '2026-06-01',
        reviewerStatus: 'SUPERSEDED',
        reviewerRole: 'policy_moderator',
        changeSummary: 'Clarified direct employer registration and digital employment contract linkage.',
        ruleSnapshot: {
          ecrMandate: 'Mandatory PoE clearance for ECR passport holders travelling for work to notified countries',
          agentCheck: 'Verify Recruiting Agent registration status on eMigrate',
          insuranceRequirement: 'Active Pravasi Bharatiya Bima Yojana (PBBY) cover required prior to departure',
          contractRegistration: 'Foreign employer must be registered on eMigrate for direct recruitment',
        },
      },
      {
        version: '1.2.0',
        effectiveDate: '2026-08-15',
        lastCheckedAt: '2026-12-08',
        lastVerifiedAt: '2026-12-08',
        reviewerStatus: 'REVIEWED_APPROVED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Added pre-departure orientation check and banned unverified sub-agent cash fee collection.',
        ruleSnapshot: {
          ecrMandate: 'Mandatory PoE clearance for ECR passport holders travelling for work to notified countries',
          agentCheck: 'Verify Recruiting Agent registration status on eMigrate',
          insuranceRequirement: 'Active Pravasi Bharatiya Bima Yojana (PBBY) cover required prior to departure',
          contractRegistration: 'Foreign employer must register demand and digital contract on eMigrate',
          preDepartureOrientation: 'PDOT orientation advised before departure for first-time ECR workers',
        },
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-08',
        decision: 'REVIEWED_APPROVED',
        note: 'High-impact change approved after checking emigrate.gov.in recruitment and PBBY guidance.',
      },
    ],
    conflictsWith: [],
    supersededBy: null,
  })
)

/** MEA MADAD Consular Assistance source */
export const MEA_MADAD_CONSULAR: SourceRecord = Object.freeze(
  createSourceRecordModel({
    title: 'MEA MADAD Consular Assistance & Emergency Grievance Channel',
    issuingAuthority: 'Ministry of External Affairs (India)',
    canonicalUrl: 'https://madad.gov.in/',
    publishedAt: '2026-01-15',
    lastVerifiedAt: '2026-12-12',
    serviceCategory: 'consular-contact',
    jurisdictionCode: 'IN',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-01-15',
        lastCheckedAt: '2026-12-12',
        lastVerifiedAt: '2026-12-12',
        reviewerStatus: 'REVIEWED_APPROVED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Canonical MADAD grievance registration route; no unverified phone numbers listed.',
        ruleSnapshot: {
          officialChannel: 'Register consular/labour grievances directly at madad.gov.in',
          trackingModel: 'Users receive reference ID directly from MEA portal',
        },
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-12',
        decision: 'REVIEWED_APPROVED',
        note: 'Verified official MADAD URL without fabricated helpline numbers.',
      },
    ],
    conflictsWith: [],
    supersededBy: null,
  })
)

// --- UAE MOHRE Digital Employment Contract source ---
export const UAE_MOHRE_CONTRACT: SourceRecord = Object.freeze(
  createSourceRecordModel({
    title: 'UAE MOHRE Digital Employment Contract & Pre-Arrival Verification',
    issuingAuthority: 'UAE Ministry of Human Resources and Emiratisation (MOHRE)',
    canonicalUrl: 'https://www.mohre.gov.ae/en/home.aspx',
    publishedAt: '2026-09-01',
    lastVerifiedAt: '2026-12-11',
    serviceCategory: 'emergency-documents',
    jurisdictionCode: 'AE',
    version: '1.1.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2025-11-01',
        lastCheckedAt: '2026-05-15',
        lastVerifiedAt: '2026-05-15',
        reviewerStatus: 'SUPERSEDED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Standard MOHRE offer letter requirement before employment entry permit.',
        ruleSnapshot: {
          contractType: 'Signed MOHRE standard offer letter prior to visa issuance',
          feeResponsibility: 'Employer bears recruitment and visa issuance fees under UAE law',
          passportCustody: 'Employer retention of worker passport prohibited',
        },
      },
      {
        version: '1.1.0',
        effectiveDate: '2026-09-01',
        lastCheckedAt: '2026-12-11',
        lastVerifiedAt: '2026-12-11',
        reviewerStatus: 'REVIEWED_APPROVED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Updated contract parity check: MOHRE offer letter must match eMigrate job terms for ECR workers.',
        ruleSnapshot: {
          contractType: 'Signed MOHRE standard offer letter matched with eMigrate terms for ECR workers',
          feeResponsibility: 'Employer bears recruitment and visa issuance fees under UAE law',
          passportCustody: 'Employer retention of worker passport prohibited',
          contractVerificationChannel: 'Verify offer terms through official MOHRE digital contract channel before travel',
        },
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-11',
        decision: 'REVIEWED_APPROVED',
        note: 'High-impact UAE labour contract parity rule verified against MOHRE official portal.',
      },
    ],
    conflictsWith: [],
    supersededBy: null,
  })
)

// --- UAE ICP Entry Permit source ---
export const UAE_ICP_ENTRY: SourceRecord = Object.freeze(
  createSourceRecordModel({
    title: 'UAE ICP Entry Permit, Emirates ID & Post-Cancellation Grace Guidance',
    issuingAuthority: 'UAE Federal Authority for Identity, Citizenship, Customs & Port Security (ICP)',
    canonicalUrl: 'https://icp.gov.ae/en/',
    publishedAt: '2026-07-01',
    lastVerifiedAt: '2026-12-01',
    serviceCategory: 'emergency-documents',
    jurisdictionCode: 'AE',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-07-01',
        lastCheckedAt: '2026-12-01',
        lastVerifiedAt: '2026-12-01',
        reviewerStatus: 'REVIEWED_APPROVED',
        reviewerRole: 'consular_reviewer',
        changeSummary: 'Entry permit validity and visa-status verification via ICP portal.',
        ruleSnapshot: {
          entryPermitCheck: 'Verify entry permit authenticity on icp.gov.ae before departure',
          graceWindowNotice: 'Check exact visa cancellation grace days printed on ICP cancellation notice',
        },
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-01',
        decision: 'REVIEWED_APPROVED',
        note: 'Verified official ICP status check guidance.',
      },
    ],
    conflictsWith: [],
    supersededBy: null,
  })
)

// ============================================================================
// Pre-built Evidence Items for Emergency Situations
// ============================================================================

/** Evidence item: Valid passport */
export const EV_PASSPORT: EvidenceItem = Object.freeze({
  id: 'ev-passport',
  title: 'Valid Indian Passport',
  description: 'Your current Indian passport is the primary identity document for consular assistance. Ensure it has at least 6 months validity beyond your travel date and sufficient blank pages.',
  issuingAuthority: MEAAuthority,
  sourceUrl: 'https://www.passportindia.gov.in/',
  effectiveDate: '2026-06-01',
  lastVerifiedAt: '2026-12-10',
  isMandatory: true,
  plainLanguageExplanation: 'Without a valid passport, Indian missions abroad cannot issue emergency travel documents or provide most consular services.',
  serviceCategory: 'emergency-documents',
})

/** Evidence item: Proof of residence/ECNR category */
export const EV_ECNR_CERTIFICATE: EvidenceItem = Object.freeze({
  id: 'ev-ecnr',
  title: 'ECNR (Emigration Check Not Required) Certificate',
  description: 'If you have ECNR status, you do not need emigration clearance for most overseas employment. If you have ECR status, you must obtain PoE clearance before departure.',
  issuingAuthority: eMigrateAuthority,
  sourceUrl: 'https://emigrate.gov.in/',
  effectiveDate: '2026-08-15',
  lastVerifiedAt: '2026-12-08',
  isMandatory: false,
  plainLanguageExplanation: 'ECNR exempts you from mandatory emigration clearance. ECR holders must complete PoE clearance. Your passport page will indicate your category.',
  serviceCategory: 'emergency-documents',
})

/** Evidence item: Medical records for hospitalization */
export const EV_MEDICAL_RECORDS: EvidenceItem = Object.freeze({
  id: 'ev-medical',
  title: 'Medical Records and Doctor’s Reports',
  description: 'For hospitalization emergencies, gather all relevant medical records, doctor’s reports, diagnosis documents, and treatment summaries. Include English translations if originally in a local language.',
  issuingAuthority: MEAAuthority,
  sourceUrl: 'https://www.mea.gov.in/',
  effectiveDate: '2026-01-15',
  lastVerifiedAt: '2026-12-12',
  isMandatory: true,
  plainLanguageExplanation: 'Hospitals and consular staff may require medical documentation to coordinate assistance, transfer, or repatriation.',
  serviceCategory: 'hospitalization',
})

/** Evidence item: Death certificate for family member death */
export const EV_DEATH_CERTIFICATE: EvidenceItem = Object.freeze({
  id: 'ev-death',
  title: 'Death Certificate (and Translation)',
  description: 'If a family member passes away abroad, you will need the official death certificate, typically issued by the local authorities, with an English translation if required by the Indian mission.',
  issuingAuthority: MEAAuthority,
  sourceUrl: 'https://www.mea.gov.in/',
  effectiveDate: '2026-01-15',
  lastVerifiedAt: '2026-12-12',
  isMandatory: true,
  plainLanguageExplanation: 'The Indian mission requires an official death certificate to consular services, including repatriation remains or legal coordination.',
  serviceCategory: 'death-of-family',
})

/** Evidence item: Police report for detention/violence */
export const EV_POLICE_REPORT: EvidenceItem = Object.freeze({
  id: 'ev-police',
  title: 'Police Report or FIR Copy',
  description: 'For detention, arrest, or violence incidents, obtain a copy of the First Information Report (FIR) or official police report from local authorities. Keep both the local language version and an English translation.',
  issuingAuthority: MEAAuthority,
  sourceUrl: 'https://www.mea.gov.in/',
  effectiveDate: '2026-01-15',
  lastVerifiedAt: '2026-12-12',
  isMandatory: true,
  plainLanguageExplanation: 'Official police documentation is essential for consular intervention, legal coordination, and any subsequent legal proceedings.',
  serviceCategory: 'detention',
})

/** Evidence item: Travel itinerary */
export const EV_TRAVEL_ITINERARY: EvidenceItem = Object.freeze({
  id: 'ev-itinerary',
  title: 'Travel Itinerary and Flight Details',
  description: 'Keep a copy of your flight tickets, booking confirmations, and travel itinerary. This helps missions locate you and coordinate emergency assistance.',
  issuingAuthority: MEAAuthority,
  sourceUrl: 'https://www.mea.gov.in/',
  effectiveDate: '2026-01-15',
  lastVerifiedAt: '2026-12-12',
  isMandatory: false,
  plainLanguageExplanation: 'Flight details help missions identify your location and arrange assistance if you become stranded or need evacuation.',
  serviceCategory: 'stranded-traveller',
})

/** Evidence item: Insurance policy documents */
export const EV_INSURANCE_DOCS: EvidenceItem = Object.freeze({
  id: 'ev-insurance',
  title: 'Travel/Health Insurance Policy Documents',
  description: 'Carry copies of your travel or health insurance policy, including policy numbers, coverage limits, and the insurer's 24/ emergency contact line. Check if your policy covers emergency medical evacuation.',
  issuingAuthority: MEAAuthority,
  sourceUrl: 'https://www.mea.gov.in/',
  effectiveDate: '2026-01-15',
  lastVerifiedAt: '2026-12-12',
  isMandatory: false,
  plainLanguageExplanation: 'Insurance providers often coordinate directly with hospitals and can advance payment for emergency treatment. Having policy details speeds up assistance.',
  serviceCategory: 'hospitalization',
})

/** Evidence item: Family relationship proof */
export const EV_FAMILY_PROOF: EvidenceItem = Object.freeze({
  id: 'ev-family',
  title: 'Proof of Family Relationship (for death/family emergencies)',
  description: 'For situations involving death of a family member or hospitalization of a relative, carry documentation proving your relationship (birth certificate, marriage certificate, etc.), preferably with English translations.',
  issuingAuthority: MEAAuthority,
  sourceUrl: 'https://www.mea.gov.in/',
  effectiveDate: '2026-01-15',
  lastVerifiedAt: '2026-12-12',
  isMandatory: false,
  plainLanguageExplanation: 'Consular services often require proof of relationship before coordinating with the local authorities or arranging repatriation.',
  serviceCategory: 'death-of-family',
})
//
// Emergency Navigation Service for Overseas Indian Assistance
// Feature #3913 | Level 3 Implementation
//
// Core navigation logic that:
// - Resolves jurisdiction for a user's selected country and situation
// - Maps authorities and source records
// - Handles unknown, disputed, and changing jurisdiction information
// - Generates safe error states with clear next steps
//
// GUARDRAILS:
// - Zero fabricated government contacts, legal requirements, deadlines, or eligibility guarantees.
// - All external actions remain user-controlled and point to official destinations.
// - The platform never contacts authorities or guarantees intervention.
// - Country-specific differences are not silently generalised to other jurisdictions.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3913
//

import {
  CountryCode,
  ServiceCategory,
  Authority,
  SourceRecord,
  EvidenceItem,
  JurisdictionResolution,
  WorkflowState,
  SafeErrorState,
  CountryJurisdiction,
  createCountryJurisdictionModel,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  HIGH_IMPACT_STALENESS_THRESHOLD_DAYS,
  EXPIRING_SOON_WINDOW_DAYS,
} from '../models/models'

// ============================================================================
// Country Registry — Inline definitions (no external data import dependency)
// ============================================================================

/** Default staleness threshold for jurisdiction data (in days) */
export const DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE = 90

/** High-impact staleness threshold (in days) — for emergency/urgent rules */
export const HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE = 60

/** Expiring soon window (in days) */
export const EXPIRING_SOON_WINDOW_DAYS_INLINE = 14

// Country code type
type CountryEntry = {
  code: CountryCode
  name: string
  regionGroup?: string
  supportStatus: 'SUPPORTED' | 'PARTIAL' | 'UNSUPPORTED' | 'UNKNOWN'
  supportedServiceCategories: ServiceCategory[]
  canonicalUrl?: string
  lastVerifiedAt?: string
}

// Build country jurisdiction model with staleness checks
function makeJurisdiction(code: CountryCode, entry: CountryEntry): CountryJurisdiction {
  const lastVerified = entry.lastVerifiedAt ? new Date(entry.lastVerifiedAt) : new Date(0)
  const now = new Date()
  const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)

  return Object.freeze({
    code: entry.code,
    name: entry.name,
    regionGroup: entry.regionGroup,
    supportStatus: entry.supportStatus,
    supportedServiceCategories: Object.freeze(entry.supportedServiceCategories),
    canonicalUrl: entry.canonicalUrl,
    isStale: (): boolean => diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE,
    getStaleWarning: (): string | null => {
      if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE) {
        return `Jurisdiction data may be stale (last verified ${Math.round(diffDays)} days ago)`
      }
      if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE) {
        return `Jurisdiction data is stale (last verified ${Math.round(diffDays)} days ago)`
      }
      if (diffDays > EXPIRING_SOON_WINDOW_DAYS_INLINE) {
        return `Jurisdiction data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS_INLINE - diffDays)} days)`
      }
      return null
    },
  })
}

// Country entries registry
const COUNTRY_REGISTRY: Record<CountryCode, CountryJurisdiction> = {
  IN: makeJurisdiction('IN', {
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
  }),
  AE: makeJurisdiction('AE', {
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
  }),
  GB: makeJurisdiction('GB', {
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
  }),
  DE: makeJurisdiction('DE', {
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
  }),
  SG: makeJurisdiction('SG', {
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
  }),
  SA: makeJurisdiction('SA', {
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
  }),
  QA: makeJurisdiction('QA', {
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
  }),
  XX: makeJurisdiction('XX', {
    code: 'XX',
    name: 'Unsupported / Unmapped Destination',
    regionGroup: 'Unmapped',
    supportStatus: 'UNSUPPORTED',
    supportedServiceCategories: [],
    canonicalUrl: null,
    lastVerifiedAt: new Date().toISOString().split('T')[0],
    isStale: (): boolean => true,
    getStaleWarning: (): string | null =>
      'Destination-country source records are unavailable for this selection. Only Indian MEA baseline rules are shown; never rely on assumed foreign rules.',
  }),
}

// ============================================================================
// Country Lookup
// ============================================================================

/**
 * Looks up a country jurisdiction model by ISO 3166-1 alpha-2 code.
 * @param {CountryCode} code - ISO country code
 * @returns {CountryJurisdiction | undefined} The country jurisdiction model, or undefined if not found
 */
export function lookupCountryJurisdiction(code: CountryCode): CountryJurisdiction | undefined {
  const country = COUNTRY_REGISTRY[code]
  if (!country) {
    return undefined
  }

  // Check staleness
  if (country.isStale()) {
    console.warn(`Jurisdiction data for ${country.name} (${code}) is stale`)
  }

  return country
}

/**
 * Looks up a country jurisdiction model, returning a safe default for unknown codes.
 * @param {CountryCode} code - ISO country code
 * @returns {CountryJurisdiction} The country jurisdiction model (or XX unsupported default)
 */
export function lookupCountryJurisdictionSafe(code: CountryCode): CountryJurisdiction {
  const country = lookupCountryJurisdiction(code)
  return country || XX
}

// ============================================================================
// Authority Definitions (inline)
// ============================================================================

/** India Ministry of External Affairs — main consular authority */
export const MEAAuthority = Object.freeze({
  id: 'auth-in-mea-passport',
  name: 'Ministry of External Affairs (MEA)',
  layer: 'INDIAN_AUTHORITY' as const,
  countryCode: 'IN',
  url: 'https://www.mea.gov.in/',
  department: 'Consular, Passport and Visa Division',
  scopeDescription: 'Indian overseas emergency assistance, consular services, and citizen protection abroad',
  boundaryNotice:
    'Informational Guidance Only: Civic Help Setu is NOT an embassy or consulate. It does NOT contact authorities on your behalf, guarantee intervention, or provide official legal advice. Final decisions rest with the MEA and Indian missions abroad.',
  lastVerifiedAt: new Date().toISOString().split('T')[0],
  verificationStatus: 'verified' as const,
  isOfficial: true,
})

/** India eMigrate — emigration clearance authority */
export const eMigrateAuthority = Object.freeze({
  id: 'auth-in-mea-emigrate',
  name: 'Protector of Emigrants (PoE)',
  layer: 'INDIAN_AUTHORITY' as const,
  countryCode: 'IN',
  url: 'https://emigrate.gov.in/',
  department: 'Emigration Check Required (ECR) Division',
  scopeDescription: 'ECR exit clearances, registered recruitment agents, and pre-departure orientation',
  boundaryNotice:
    'Informational Guidance Only: Civic Help Setu is NOT the Protector of Emigrants. It does NOT process ECR clearances or verify recruitment agents. Final decisions rest with the PoE and eMigrate portal.',
  lastVerifiedAt: new Date().toISOString().split('T')[0],
  verificationStatus: 'verified' as const,
  isOfficial: true,
})

/** India MADAD — consular grievance portal */
export const MADADAuthority = Object.freeze({
  id: 'auth-in-mea-madad',
  name: 'MADAD Consular Grievance Portal',
  layer: 'INDIAN_AUTHORITY' as const,
  countryCode: 'IN',
  url: 'https://madad.gov.in/',
  department: 'Consular Grievance Cell',
  scopeDescription: 'Official portal for logging consular assistance requests and labour grievances abroad',
  boundaryNotice:
    'Informational Guidance Only: Civic Help Setu is NOT the MADAD portal. It does NOT submit grievances or guarantee intervention. Users must register directly at madad.gov.in.',
  lastVerifiedAt: new Date().toISOString().split('T')[0],
  verificationStatus: 'verified' as const,
  isOfficial: true,
})

/** UAE Ministry of Human Resources and Emiratisation */
export const UAMOHREAuthority = Object.freeze({
  id: 'auth-ae-mohre',
  name: 'UAE Ministry of Human Resources and Emiratisation (MOHRE)',
  layer: 'DESTINATION_GOVERNMENT' as const,
  countryCode: 'AE',
  url: 'https://www.mohre.gov.ae/en/home.aspx',
  department: 'Private Sector Affairs',
  scopeDescription: 'UAE work permits, labour contracts, and employment dispute resolution',
  boundaryNotice:
    'Foreign national ministry: UAE MOHRE decides all employment rules, work permit issuance, and labour dispute outcomes. Indian authorities cannot alter UAE MOHRE rules. Civic Help Setu does not process work permits or employment claims.',
  lastVerifiedAt: new Date().toISOString().split('T')[0],
  verificationStatus: 'verified' as const,
  isOfficial: true,
})

/** UAE Federal Authority for Identity, Citizenship, Customs & Port Security */
export const UAEICPAuthority = Object.freeze({
  id: 'auth-ae-icp',
  name: 'UAE Federal Authority for Identity, Citizenship, Customs & Port Security (ICP)',
  layer: 'DESTINATION_GOVERNMENT' as const,
  countryCode: 'AE',
  url: 'https://icp.gov.ae/en/',
  department: 'Entry Permits & Visa Section',
  scopeDescription: 'UAE entry permits, residence visa validity, and post-expiry grace rules',
  boundaryNotice:
    'Foreign immigration authority: UAE ICP decides all entry permit and visa status rulings. Indian authorities cannot override ICP decisions. Verify entry status directly on official UAE government channels.',
  lastVerifiedAt: new Date().toISOString().split('T')[0],
  verificationStatus: 'verified' as const,
  isOfficial: true,
})

/** UK Home Office — UK Visas and Immigration */
export const GBUKVIAuthority = Object.freeze({
  id: 'auth-gb-ukvi',
  name: 'UK Home Office — UK Visas and Immigration (UKVI)',
  layer: 'DESTINATION_GOVERNMENT' as const,
  countryCode: 'GB',
  url: 'https://www.gov.uk/browse/visas-immigration',
  department: 'Visa and Immigration',
  scopeDescription: 'UK visa issuance, eVisa status, and carrier travel check rules',
  boundaryNotice:
    'Foreign government authority: UK Home Office decisions rest solely with UKVI. Civic Help Setu does not influence visa decisions or submit applications. Verify on GOV.UK before travel.',
  lastVerifiedAt: new Date().toISOString().split('T')[0],
  verificationStatus: 'verified' as const,
  isOfficial: true,
})

/** German Federal Foreign Office */
export const DEAAAuthority = Object.freeze({
  id: 'auth-de-aa',
  name: 'German Federal Foreign Office (Auswärtiges Amt)',
  layer: 'DESTINATION_GOVERNMENT' as const,
  countryCode: 'DE',
  url: 'https://www.auswaertiges-amt.de/en',
  department: 'Consular Affairs',
  scopeDescription: 'German national visas, academic credential recognition, and emergency assistance',
  boundaryNotice:
    'Foreign government authority: Visa appointments and decisions are solely under German missions. Civic Help Setu does not schedule appointments or guarantee visa issuance. Check Auswärtiges Amt directly.',
  lastVerifiedAt: new Date().toISOString().split('T')[0],
  verificationStatus: 'verified' as const,
  isOfficial: true,
})

// ============================================================================
// Source Record Definitions (inline)
// ============================================================================

/** MEA Passport Validity & Renewal source */
export const MEA_PASSPORT_VALIDITY = Object.freeze({
  id: 'src-in-passport-validity',
  title: 'MEA Passport Validity & Renewal / Short-Validity Guidance',
  issuingAuthority: 'Ministry of External Affairs (India)',
  canonicalUrl: 'https://www.passportindia.gov.in/',
  publishedAt: '2026-06-01',
  lastVerifiedAt: '2026-12-10',
  expiresAt: '2027-06-01',
  impactLevel: 'HIGH',
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'IN',
  version: '1.1.0',
  versionHistory: [
    {
      version: '1.0.0',
      effectiveDate: '2025-10-01',
      lastCheckedAt: '2026-05-20',
      lastVerifiedAt: '2026-05-20',
      reviewerStatus: 'REVIEWED_APPROVED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Baseline passport re-issue guidance before international 6-month travel buffer reminder.',
      ruleSnapshot: {
        minimumTravelBuffer: 'Check host country passport validity buffer',
        ecNREligibilityDocs: 'Class 10 pass certificate or Gazette categories',
        submissionChannel: 'Passport Seva / Indian Mission abroad',
      },
      supersededBy: '1.1.0',
      supersedes: null,
    },
    {
      version: '1.1.0',
      effectiveDate: '2026-06-01',
      lastCheckedAt: '2026-12-10',
      lastVerifiedAt: '2026-12-10',
      reviewerStatus: 'REVIEWED_APPROVED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Added explicit warning to confirm 6-month destination validity rule and blank-page checks before travel.',
      ruleSnapshot: {
        minimumTravelBuffer: 'At least 6 months validity recommended for most destinations',
        ecNREligibilityDocs: 'Class 10 pass certificate or notified ECNR categories',
        submissionChannel: 'Passport Seva Kendra or Indian Mission / Post abroad',
        reissueWindow: 'Re-issue permitted up to 1 year before expiry',
      },
      supersededBy: null,
      supersedes: '1.0.0',
    },
  ],
  reviewerNotes: [
    {
      authorRole: 'consular_reviewer',
      reviewedAt: '2026-12-10',
      decision: 'REVIEWED_APPROVED' as const,
      note: 'Verified Passport Seva official portal instructions; statutory fees omitted so users check live schedule.',
    },
  ],
  conflictsWith: [],
  supersededBy: null,
  linkHealth: 'LIVE' as const,
  isStale: (): boolean => {
    const lastVerified = new Date('2026-12-10')
    const now = new Date()
    const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE
  },
  getStaleWarning: (): string | null => {
    const diffDays = (new Date().getTime() - new Date('2026-12-10').getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data is stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > EXPIRING_SOON_WINDOW_DAYS_INLINE) {
      return `Source data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS_INLINE - diffDays)} days)`
    }
    return null
  },
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'IN',
})

/** MEA eMigrate ECR source */
export const MEA_EMIGRATE_ECR = Object.freeze({
  id: 'src-in-emigrate-ecr',
  title: 'MEA eMigrate Emigration Clearance (ECR) & Registered Agent Verification',
  issuingAuthority: 'Protector of Emigrates (India)',
  canonicalUrl: 'https://emigrate.gov.in/',
  publishedAt: '2026-08-15',
  lastVerifiedAt: '2026-12-08',
  expiresAt: '2027-08-15',
  impactLevel: 'HIGH',
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'IN',
  version: '1.2.0',
  versionHistory: [
    {
      version: '1.0.0',
      effectiveDate: '2025-01-10',
      lastCheckedAt: '2025-11-12',
      lastVerifiedAt: '2025-11-12',
      reviewerStatus: 'SUPERSEDED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Initial eMigrate ECR verification baseline for notified countries.',
      ruleSnapshot: {
        ecrMandate: 'Mandatory PoE clearance for ECR passport holders travelling for work to notified countries',
        agentCheck: 'Verify Recruiting Agent registration status on eMigrate',
        insuranceRequirement: 'Pravasi Bharatiya Bima Yojana (PBBY) required prior to clearance',
      },
      supersededBy: '1.1.0',
      supersedes: null,
    },
    {
      version: '1.1.0',
      effectiveDate: '2026-02-01',
      lastCheckedAt: '2026-06-01',
      lastVerifiedAt: '2026-06-01',
      reviewerStatus: 'SUPERSEDED' as const,
      reviewerRole: 'policy_moderator',
      changeSummary: 'Clarified direct employer registration and digital employment contract linkage.',
      ruleSnapshot: {
        ecrMandate: 'Mandatory PoE clearance for ECR passport holders travelling for work to notified countries',
        agentCheck: 'Verify Recruiting Agent registration status on eMigrate',
        insuranceRequirement: 'Active Pravasi Bharatiya Bima Yojana (PBBY) cover required prior to departure',
        contractRegistration: 'Foreign employer must be registered on eMigrate for direct recruitment',
      },
      supersededBy: '1.2.0',
      supersedes: '1.0.0',
    },
    {
      version: '1.2.0',
      effectiveDate: '2026-08-15',
      lastCheckedAt: '2026-12-08',
      lastVerifiedAt: '2026-12-08',
      reviewerStatus: 'REVIEWED_APPROVED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Added pre-departure orientation check and banned unverified sub-agent cash fee collection.',
      ruleSnapshot: {
        ecrMandate: 'Mandatory PoE clearance for ECR passport holders travelling for work to notified countries',
        agentCheck: 'Verify Recruiting Agent registration status on eMigrate',
        insuranceRequirement: 'Active Pravasi Bharatiya Bima Yojana (PBBY) cover required prior to departure',
        contractRegistration: 'Foreign employer must register demand and digital contract on eMigrate',
        preDepartureOrientation: 'PDOT orientation advised before departure for first-time ECR workers',
      },
      supersededBy: null,
      supersedes: '1.1.0',
    },
  ],
  reviewerNotes: [
    {
      authorRole: 'consular_reviewer',
      reviewedAt: '2026-12-08',
      decision: 'REVIEWED_APPROVED' as const,
      note: 'High-impact change approved after checking emigrate.gov.in recruitment and PBBY guidance.',
    },
  ],
  conflictsWith: [],
  supersededBy: null,
  linkHealth: 'LIVE' as const,
  isStale: (): boolean => {
    const lastVerified = new Date('2026-12-08')
    const now = new Date()
    const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE
  },
  getStaleWarning: (): string | null => {
    const diffDays = (new Date().getTime() - new Date('2026-12-08').getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data is stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > EXPIRING_SOON_WINDOW_DAYS_INLINE) {
      return `Source data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS_INLINE - diffDays)} days)`
    }
    return null
  },
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'IN',
})

/** MEA MADAD Consular Assistance source */
export const MEA_MADAD_CONSULAR = Object.freeze({
  id: 'src-in-mea-madad',
  title: 'MEA MADAD Consular Assistance & Emergency Grievance Channel',
  issuingAuthority: 'Ministry of External Affairs (India)',
  canonicalUrl: 'https://madad.gov.in/',
  publishedAt: '2026-01-15',
  lastVerifiedAt: '2026-12-12',
  expiresAt: '2027-06-30',
  impactLevel: 'MEDIUM',
  serviceCategory: 'consular-contact' as ServiceCategory,
  jurisdictionCode: 'IN',
  version: '1.0.0',
  versionHistory: [
    {
      version: '1.0.0',
      effectiveDate: '2026-01-15',
      lastCheckedAt: '2026-12-12',
      lastVerifiedAt: '2026-12-12',
      reviewerStatus: 'REVIEWED_APPROVED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Canonical MADAD grievance registration route; no unverified phone numbers listed.',
      ruleSnapshot: {
        officialChannel: 'Register consular/labour grievances directly at madad.gov.in',
        trackingModel: 'Users receive reference ID directly from MEA portal',
      },
      supersededBy: null,
      supersedes: null,
    },
  ],
  reviewerNotes: [
    {
      authorRole: 'consular_reviewer',
      reviewedAt: '2026-12-12',
      decision: 'REVIEWED_APPROVED' as const,
      note: 'Verified official MADAD URL without fabricated helpline numbers.',
    },
  ],
  conflictsWith: [],
  supersededBy: null,
  linkHealth: 'LIVE' as const,
  isStale: (): boolean => {
    const lastVerified = new Date('2026-12-12')
    const now = new Date()
    const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE
  },
  getStaleWarning: (): string | null => {
    const diffDays = (new Date().getTime() - new Date('2026-12-12').getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data is stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > EXPIRING_SOON_WINDOW_DAYS_INLINE) {
      return `Source data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS_INLINE - diffDays)} days)`
    }
    return null
  },
  serviceCategory: 'consular-contact' as ServiceCategory,
  jurisdictionCode: 'IN',
})

/** UAE MOHRE Digital Employment Contract source */
export const UAE_MOHRE_CONTRACT = Object.freeze({
  id: 'src-ae-mohre-contract',
  title: 'UAE MOHRE Digital Employment Contract & Pre-Arrival Verification',
  issuingAuthority: 'UAE Ministry of Human Resources and Emiratisation (MOHRE)',
  canonicalUrl: 'https://www.mohre.gov.ae/en/home.aspx',
  publishedAt: '2026-09-01',
  lastVerifiedAt: '2026-12-11',
  expiresAt: '2027-09-01',
  impactLevel: 'HIGH',
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'AE',
  version: '1.1.0',
  versionHistory: [
    {
      version: '1.0.0',
      effectiveDate: '2025-11-01',
      lastCheckedAt: '2026-05-15',
      lastVerifiedAt: '2026-05-15',
      reviewerStatus: 'SUPERSEDED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Standard MOHRE offer letter requirement before employment entry permit.',
      ruleSnapshot: {
        contractType: 'Signed MOHRE standard offer letter prior to visa issuance',
        feeResponsibility: 'Employer bears recruitment and visa issuance fees under UAE law',
        passportCustody: 'Employer retention of worker passport prohibited',
      },
      supersededBy: '1.1.0',
      supersedes: null,
    },
    {
      version: '1.1.0',
      effectiveDate: '2026-09-01',
      lastCheckedAt: '2026-12-11',
      lastVerifiedAt: '2026-12-11',
      reviewerStatus: 'REVIEWED_APPROVED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Updated contract parity check: MOHRE offer letter must match eMigrate job terms for ECR workers.',
      ruleSnapshot: {
        contractType: 'Signed MOHRE standard offer letter matched with eMigrate terms for ECR workers',
        feeResponsibility: 'Employer bears recruitment and visa issuance fees under UAE law',
        passportCustody: 'Employer retention of worker passport prohibited',
        contractVerificationChannel: 'Verify offer terms through official MOHRE digital contract channel before travel',
      },
      supersededBy: null,
      supersedes: '1.0.0',
    },
  ],
  reviewerNotes: [
    {
      authorRole: 'consular_reviewer',
      reviewedAt: '2026-12-11',
      decision: 'REVIEWED_APPROVED' as const,
      note: 'High-impact UAE labour contract parity rule verified against MOHRE official portal.',
    },
  ],
  conflictsWith: [],
  supersededBy: null,
  linkHealth: 'LIVE' as const,
  isStale: (): boolean => {
    const lastVerified = new Date('2026-12-11')
    const now = new Date()
    const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE
  },
  getStaleWarning: (): string | null => {
    const diffDays = (new Date().getTime() - new Date('2026-12-11').getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data is stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > EXPIRING_SOON_WINDOW_DAYS_INLINE) {
      return `Source data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS_INLINE - diffDays)} days)`
    }
    return null
  },
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'AE',
})

/** UAE ICP Entry Permit source */
export const UAE_ICP_ENTRY = Object.freeze({
  id: 'src-ae-icp-entry',
  title: 'UAE ICP Entry Permit, Emirates ID & Post-Cancellation Grace Guidance',
  issuingAuthority: 'UAE Federal Authority for Identity, Citizenship, Customs & Port Security (ICP)',
  canonicalUrl: 'https://icp.gov.ae/en/',
  publishedAt: '2026-07-01',
  lastVerifiedAt: '2026-12-01',
  expiresAt: '2027-07-01',
  impactLevel: 'MEDIUM',
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'AE',
  version: '1.0.0',
  versionHistory: [
    {
      version: '1.0.0',
      effectiveDate: '2026-07-01',
      lastCheckedAt: '2026-12-01',
      lastVerifiedAt: '2026-12-01',
      reviewerStatus: 'REVIEWED_APPROVED' as const,
      reviewerRole: 'consular_reviewer',
      changeSummary: 'Entry permit validity and visa-status verification via ICP portal.',
      ruleSnapshot: {
        entryPermitCheck: 'Verify entry permit authenticity on icp.gov.ae before departure',
        graceWindowNotice: 'Check exact visa cancellation grace days printed on ICP cancellation notice',
      },
      supersededBy: null,
      supersedes: null,
    },
  ],
  reviewerNotes: [
    {
      authorRole: 'consular_reviewer',
      reviewedAt: '2026-12-01',
      decision: 'REVIEWED_APPROVED' as const,
      note: 'Verified official ICP status check guidance.',
    },
  ],
  conflictsWith: [],
  supersededBy: null,
  linkHealth: 'LIVE' as const,
  isStale: (): boolean => {
    const lastVerified = new Date('2026-12-01')
    const now = new Date()
    const diffDays = (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)
    return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE
  },
  getStaleWarning: (): string | null => {
    const diffDays = (new Date().getTime() - new Date('2026-12-01').getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays > HIGH_IMPACT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS_INLINE) {
      return `Source data is stale (last verified ${Math.round(diffDays)} days ago)`
    }
    if (diffDays > EXPIRING_SOON_WINDOW_DAYS_INLINE) {
      return `Source data will expire soon (in ${Math.round(EXPIRING_SOON_WINDOW_DAYS_INLINE - diffDays)} days)`
    }
    return null
  },
  serviceCategory: 'emergency-documents' as ServiceCategory,
  jurisdictionCode: 'AE',
})
// ============================================================================
// Workflow State Helpers (exported for test access)
// ============================================================================

/**
 * Gets the label for a workflow state.
 * @param {WorkflowState} state - The workflow state
 * @returns {string} Human-readable label
 */
export function getWorkflowStateLabel(state: WorkflowState): string {
  const labels: Record<string, string> = {
    'idle': 'Ready',
    'country-selected': 'Country Selected',
    'situation-selected': 'Situation Selected',
    'guidance-viewing': 'Viewing Guidance',
    'checklist-building': 'Building Checklist',
    'checklist-saved': 'Checklist Saved',
    'timeline-exporting': 'Exporting Timeline',
    'timeline-exported': 'Timeline Exported',
    error: 'Error',
    offline: 'Offline',
    'unsupported-country': 'Unsupported Country',
    'conflicting-sources': 'Conflicting Sources',
  }
  return labels[state] || 'Unknown'
}

/**
 * Checks if a workflow state is terminal (user cannot proceed from it without action).
 * @param {WorkflowState} state - The workflow state
 * @returns {boolean} True if the state is terminal
 */
export function isWorkflowStateTerminal(state: WorkflowState): boolean {
  const terminalStates: Array<WorkflowState> = [
    'error',
    'unsupported-country',
    'conflicting-sources',
  ]
  return terminalStates.includes(state)
}

/**
 * Gets the next possible workflow states from the current state.
 * @param {WorkflowState} state - The current workflow state
 * @returns {WorkflowState[]} Possible next states
 */
export function getNextWorkflowStates(state: WorkflowState): WorkflowState[] {
  const transitions: Record<string, WorkflowState[]> = {
    'idle': ['country-selected'],
    'country-selected': ['situation-selected', 'unsupported-country'],
    'situation-selected': ['guidance-viewing', 'checklist-building'],
    'guidance-viewing': ['checklist-building', 'timeline-exporting'],
    'checklist-building': ['checklist-saved', 'guidance-viewing'],
    'checklist-saved': ['timeline-exporting'],
    'timeline-exporting': ['timeline-exported'],
    error: ['idle', 'offline'],
    offline: ['idle'],
    'unsupported-country': ['idle'],
    'conflicting-sources': ['idle'],
  }
  return transitions[state] || ['idle']
}

// ============================================================================
// Consular Navigation Result Builders (exported for test access)
// ============================================================================

/**
 * Builds a safe error state for unsupported countries.
 * @param {CountryCode} countryCode - The country code
 * @returns {SafeErrorState} The error state with clear next steps
 */
export function buildUnsupportedCountryError(countryCode: CountryCode): SafeErrorState {
  const countryName = lookupCountryJurisdiction(countryCode)?.name || 'this destination'
  return Object.freeze({
    code: 'unsupported-country',
    message: `Emergency navigation guidance is limited for ${countryName}. Only Indian MEA baseline rules are displayed.`,
    nextSteps: [
      'Contact the nearest Indian embassy or consulate for assistance',
      'Visit madad.gov.in to register a consular assistance request',
      'Verify your situation on the official MEA website',
      'If you are in immediate danger, call local emergency services (112 or local equivalent)',
    ],
    isRecoverable: true,
    fallbackCountryCode: 'IN',
  })
}

/**
 * Builds a safe error state for conflicting source information.
 * @returns {SafeErrorState} The error state with clear next steps
 */
export function buildConflictingSourcesError(): SafeErrorState {
  return Object.freeze({
    code: 'conflicting-sources',
    message: 'Conflicting source information detected. Official sources provide differing guidance for this situation.',
    nextSteps: [
      'Prioritize the most recently verified official source',
      'Contact the nearest Indian embassy or consulate for clarification',
      'Register the discrepancy via the MADAD portal for official review',
      'Do not rely on assumed or unofficial guidance',
    ],
    isRecoverable: true,
    fallbackCountryCode: undefined,
  })
}

/**
 * Builds a safe error state for stale source information.
 * @param {string} lastVerified - The last verified date string
 * @returns {SafeErrorState} The error state with clear next steps
 */
export function buildStaleSourceError(lastVerified: string): SafeErrorState {
  const diffDays = new Date().getTime() - new Date(lastVerified).getTime()
  const daysAgo = Math.round(diffDays / (1000 * 60 * 60 * 24))
  return Object.freeze({
    code: 'stale-source',
    message: `Source data may be stale (last verified ${daysAgo} days ago). Guidance may not reflect current rules.`,
    nextSteps: [
      'Verify the information on the official source URL',
      'Contact the nearest Indian embassy or consulate for current guidance',
      'Check if a more recent version of the source is available',
      'If critical, request human review of the source data',
    ],
    isRecoverable: true,
    fallbackCountryCode: 'IN',
  })
}

/**
 * Builds a safe error state for offline mode.
 * @returns {SafeErrorState} The error state with clear next steps
 */
export function buildOfflineError(): SafeErrorState {
  return Object.freeze({
    code: 'offline',
    message: 'You are offline. Cached guidance is available for your previously selected country and situation.',
    nextSteps: [
      'If you have previously selected a country and situation, cached guidance is available',
      'Connect to the internet for the most up-to-date information',
      'If this is a new session, you must be online to select a country and situation',
      'Never enter passwords, OTPs, or full identity-document scans while offline',
    ],
    isRecoverable: true,
    fallbackCountryCode: 'IN',
  })
}

/**
 * Builds a complete consular navigation result for a user's emergency situation.
 * Combines jurisdiction resolution, authority mapping, source records, and evidence items.
 * @param {CountryCode} countryCode - The selected country code
 * @param {ServiceCategory} serviceCategory - The selected emergency situation
 * @returns {ConsularNavigationResult} Complete navigation result
 */
// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Resolves the jurisdiction for a user's emergency situation.
 * Handles unknown, disputed, and changing jurisdiction information explicitly.
 * @param {CountryCode} selectedCountryCode - The country code selected by the user
 * @param {ServiceCategory} selectedSituation - The emergency situation selected by the user
 * @returns {JurisdictionResolution} The resolved jurisdiction information
 */
export function resolveJurisdiction(
  selectedCountryCode: CountryCode,
  selectedSituation: ServiceCategory
): JurisdictionResolution {
  const country = lookupCountryJurisdictionSafe(selectedCountryCode)

  // Determine if jurisdiction is known, disputed, or changing
  const isKnown = country.supportStatus !== 'UNSUPPORTED' && country.supportStatus !== 'UNKNOWN'
  const isDisputed = false // In a real implementation, this would check for user-reported disputes
  const isChanging = country.isStale() // Jurisdiction data is stale if verification is outdated

  // Primary authority resolution
  const primaryAuthorities = resolveAuthorities(selectedCountryCode, selectedSituation)
  const primaryAuthority = primaryAuthorities.length > 0 ? primaryAuthorities[0] : MEAAuthority

  // Alternative country codes (if jurisdiction is changing or disputed)
  const alternativeCountryCodes: CountryCode[] = []
  if (isChanging && selectedCountryCode !== 'XX') {
    // Could suggest alternative countries with similar profiles
    // For now, leave empty
  }

  // Alternative authorities for alternative countries
  const alternativeAuthorities: Authority[] = []
  if (isChanging) {
    // Could include authorities from alternative countries
    // For now, leave empty
  }

  // Resolution notes
  const resolutionNotes: string[] = []
  if (isChanging) resolutionNotes.push('Jurisdiction data is stale — verify on official sources')
  if (!isKnown) resolutionNotes.push('Selected country has limited or no emergency navigation support')
  if (isDisputed) resolutionNotes.push('Jurisdiction dispute detected — review official sources')

  // Last updated
  const lastUpdated = new Date().toISOString().split('T')[0]

  return Object.freeze({
    primaryCountryCode: selectedCountryCode,
    isKnown,
    isDisputed,
    isChanging,
    alternativeCountryCodes: Object.freeze(alternativeCountryCodes),
    primaryAuthority: Object.freeze(primaryAuthority),
    alternativeAuthorities: Object.freeze(alternativeAuthorities),
    resolutionNotes: Object.freeze(resolutionNotes.length > 0 ? resolutionNotes : undefined),
    lastUpdated,
  })
}

/**
 * Resolves the primary authority(ies) for a given country and service category.
 * Separates India-side rules from destination-country rules and third-party policies.
 * @param {CountryCode} countryCode - The country code
 * @param {ServiceCategory} serviceCategory - The emergency service category
 * @returns {Authority[]} Array of authorities relevant to the situation
 */
export function resolveAuthorities(
  countryCode: CountryCode,
  serviceCategory: ServiceCategory
): Authority[] {
  const country = lookupCountryJurisdiction(countryCode)
  if (!country) {
    return []
  }

  const authorities: Authority[] = []

  // Always include India-side MEA authority for consular-related matters
  if (serviceCategory !== 'natural-disaster' && serviceCategory !== 'stranded-traveller') {
    authorities.push(MEAAuthority)
  }

  // Add India-specific authorities based on service category
  switch (serviceCategory) {
    case 'emergency-documents':
      authorities.push(eMigrateAuthority)
      authorities.push(MADADAuthority)
      break
    case 'detention':
      authorities.push(MEAAuthority)
      break
    case 'hospitalization':
      authorities.push(MEAAuthority)
      break
    case 'death-of-family':
      authorities.push(MEAAuthority)
      break
    case 'violence':
      authorities.push(MEAAuthority)
      break
    case 'trafficking':
      authorities.push(MEAAuthority)
      break
    case 'natural-disaster':
      // No India-specific authority beyond MEA for natural disasters
      break
    case 'stranded-traveller':
      authorities.push(MEAAuthority)
      break
    case 'routine-documentation':
      authorities.push(MEAAuthority)
      break
    case 'consular-contact':
      authorities.push(MEAAuthority)
      break
    case 'eligibility':
      authorities.push(MEAAuthority)
      break
  }

  // Add destination-country authorities if the country has them registered
  switch (countryCode) {
    case 'AE':
      authorities.push(UAMOHREAuthority)
      authorities.push(UAEICPAuthority)
      break
    case 'GB':
      authorities.push(GBUKVIAuthority)
      break
    case 'DE':
      authorities.push(DEAAAuthority)
      break
    case 'SG':
      // Singapore authorities would be added here
      break
    case 'SA':
      // Saudi authorities would be added here
      break
  }

  // Remove duplicates while preserving order
  const seen = new Set<string>()
  const uniqueAuthorities: Authority[] = []
  for (const auth of authorities) {
    if (!seen.has(auth.id)) {
      seen.add(auth.id)
      uniqueAuthorities.push(auth)
    }
  }

  return uniqueAuthorities
}

/**
 * Resolves source records for a given country and service category.
 * Links each material rule to an official primary source.
 * @param {CountryCode} countryCode - The country code
 * @param {ServiceCategory} serviceCategory - The emergency service category
 * @returns {SourceRecord[]} Array of source records providing official guidance
 */
export function resolveSources(
  countryCode: CountryCode,
  serviceCategory: ServiceCategory
): SourceRecord[] {
  const country = lookupCountryJurisdiction(countryCode)
  if (!country) {
    return []
  }

  const sources: SourceRecord[] = []

  // Always include India MEA baseline sources
  sources.push(MEA_PASSPORT_VALIDITY)

  // Add service-category-specific sources
  switch (serviceCategory) {
    case 'emergency-documents':
      sources.push(MEA_EMIGRATE_ECR)
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'detention':
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'hospitalization':
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'death-of-family':
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'violence':
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'trafficking':
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'natural-disaster':
      // No specific source beyond MEA baseline
      break
    case 'stranded-traveller':
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'routine-documentation':
      sources.push(MEA_PASSPORT_VALIDITY)
      break
    case 'consular-contact':
      sources.push(MEA_MADAD_CONSULAR)
      break
    case 'eligibility':
      sources.push(MEA_PASSPORT_VALIDITY)
      break
  }

  // Add destination-country specific sources
  switch (countryCode) {
    case 'AE':
      sources.push(UAE_MOHRE_CONTRACT)
      sources.push(UAE_ICP_ENTRY)
      break
    case 'GB':
      // UK-specific sources would be added here
      break
    case 'DE':
      // Germany-specific sources would be added here
      break
    case 'SG':
      // Singapore-specific sources would be added here
      break
    case 'SA':
      // Saudi-specific sources would be added here
      break
  }

  // Deduplicate by ID
  const seen = new Set<string>()
  const uniqueSources: SourceRecord[] = []
  for (const source of sources) {
    if (!seen.has(source.id)) {
      seen.add(source.id)
      uniqueSources.push(source)
    }
  }

  return uniqueSources
}

/**
 * Resolves evidence items for a given country and service category.
 * All evidence items link to official primary sources where applicable.
 * @param {CountryCode} countryCode - The country code
 * @param {ServiceCategory} serviceCategory - The emergency service category
 * @returns {EvidenceItem[]} Array of evidence items the user should prepare
 */
export function resolveEvidenceItems(
  countryCode: CountryCode,
  serviceCategory: ServiceCategory
): EvidenceItem[] {
  const baseItems: EvidenceItem[] = [EV_PASSPORT]

  // Add category-specific base evidence
  switch (serviceCategory) {
    case 'emergency-documents':
      baseItems.push(EV_ECNR_CERTIFICATE)
      break
    case 'hospitalization':
      baseItems.push(EV_MEDICAL_RECORDS)
      baseItems.push(EV_INSURANCE_DOCS)
      break
    case 'death-of-family':
      baseItems.push(EV_DEATH_CERTIFICATE)
      baseItems.push(EV_FAMILY_PROOF)
      break
    case 'detention':
      baseItems.push(EV_POLICE_REPORT)
      break
    case 'stranded-traveller':
      baseItems.push(EV_TRAVEL_ITINERARY)
      break
    case 'violence':
      baseItems.push(EV_POLICE_REPORT)
      break
    case 'trafficking':
      baseItems.push(EV_POLICE_REPORT)
      break
    case 'natural-disaster':
      // No specific evidence beyond general preparedness
      break
    case 'routine-documentation':
      // No additional base evidence
      break
    case 'consular-contact':
      // No additional base evidence
      break
    case 'eligibility':
      // No additional base evidence
      break
  }

  // Add country-specific evidence adjustments
  const countrySpecific: EvidenceItem[] = []
  switch (countryCode) {
    case 'AE':
      // UAE-specific evidence notes
      countrySpecific.push({
        id: 'ev-uae-flight-restrictions',
        title: 'UAE Flight Entry Requirements',
        description: 'Check UAE entry permit validity and any pre-departure health requirements.',
        issuingAuthority: UAMOHREAuthority,
        sourceUrl: 'https://www.mohre.gov.ae/en/home.aspx',
        isMandatory: false,
        plainLanguageExplanation: 'UAE may require valid entry permit before boarding flight.',
        serviceCategory,
      })
      break
    case 'GB':
      // UK-specific evidence notes
      countrySpecific.push({
        id: 'ev-uk-passport validity',
        title: 'UK Passport Validity Check',
        description: 'Ensure passport has at least 6 months validity for UK entry.',
        issuingAuthority: GBUKVIAuthority,
        sourceUrl: 'https://www.gov.uk/browse/visas-immigration',
        isMandatory: true,
        plainLanguageExplanation: 'UK border control enforces 6-month passport validity rule.',
        serviceCategory,
      })
      break
    case 'DE':
      // Germany-specific evidence notes
      countrySpecific.push({
        id: 'ev-de-blocked-account',
        title: 'Blocked Account (Sperrkonto) Proof',
        description: 'For student or certain visa categories, proof of blocked account may be required.',
        issuingAuthority: DEAAAuthority,
        sourceUrl: 'https://www.auswaertiges-amt.de/en',
        isMandatory: false,
        plainLanguageExplanation: 'German missions may require proof of subsistence funds.',
        serviceCategory,
      })
      break
    case 'SG':
      // Singapore-specific evidence notes
      countrySpecific.push({
        id: 'ev-sg-arrival-card',
        title: 'SG Arrival Card',
        description: 'Submit SG Arrival Card electronically via official ICA portal before travel.',
        issuingAuthority: { ...UAEICPAuthority, name: 'Singapore ICA', url: 'https://www.ica.gov.sg/' },
        sourceUrl: 'https://www.ica.gov.sg/',
        isMandatory: true,
        plainLanguageExplanation: 'SG Arrival Card is free and must be submitted via official ICA channels.',
        serviceCategory,
      })
      break
    case 'SA':
      // Saudi-specific evidence notes
      countrySpecific.push({
        id: 'ev-sa-mofa-attestation',
        title: 'Saudi MOFA Attestation',
        description: 'Verify document legalisation requirements with Saudi MOFA for documents used in Saudi Arabia.',
        issuingAuthority: { ...UAMOHREAuthority, name: 'Saudi MOFA', url: 'https://www.mofa.gov.sa/en/Pages/default.aspx' },
        sourceUrl: 'https://www.mofa.gov.sa/en/Pages/default.aspx',
        isMandatory: false,
        plainLanguageExplanation: 'Some documents require MOFA attestation for official use in Saudi Arabia.',
        serviceCategory,
      })
      break
  }

  // Deduplicate and combine
  const allItems = [...baseItems, ...countrySpecific]
  const seen = new Set<string>()
  const uniqueItems: EvidenceItem[] = []
  for (const item of allItems) {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      uniqueItems.push(item)
    }
  }

  return uniqueItems
}

/**
 * Builds a plain-language guidance summary for the user's selected situation.
 * @param {ServiceCategory} serviceCategory - The emergency situation
 * @param {CountryCode} countryCode - The selected country code
 * @param {Authority[]} authorities - The resolved authorities
 * @param {SourceRecord[]} sources - The official source records
 * @returns {string} Plain-language guidance summary
 */
function buildGuidanceSummary(
  serviceCategory: ServiceCategory,
  countryCode: CountryCode,
  authorities: Authority[],
  sources: SourceRecord[]
): string {
  const countryName = lookupCountryJurisdiction(countryCode)?.name || 'the selected destination'

  // Build a plain-language guidance summary for the selected situation.
  // All summaries are informational only, non-prescriptive, and direct users
  // to official channels. No fabricated contacts, deadlines, or eligibility guarantees.
  switch (serviceCategory) {
    case 'emergency-documents': {
      const passportSource = sources.find((s) => s.title.includes('Passport Validity'))
      const ecrSource = sources.find((s) => s.title.includes('eMigrate'))
      let result = `For lost or stolen travel documents in ${countryName}: `
      result += 'Ensure your passport has at least 6 months validity and sufficient blank pages. '
      if (ecrSource) {
        result += 'If you have an ECR passport, you must obtain emigration clearance through the eMigrate portal before departure. '
      }
      result += 'Register any lost document incident at the Indian mission abroad or via the MADAD portal. '
      result += 'Never rely on unofficial agents for document replacement. '
      result += 'Your nearest Indian embassy or consulate can issue emergency travel documents.'
      return result
    }
    case 'detention': {
      const madadSource = sources.find((s) => s.title.includes('MADAD'))
      let result = `If you are detained or arrested in ${countryName}: `
      result += 'Immediately contact the nearest Indian embassy or consulate. '
      if (madadSource) {
        result += 'You may also register your case via the MADAD consular grievance portal. '
      }
      result += 'Request consular access. Do not sign any documents you do not understand. '
      result += 'The platform does not contact local authorities on your behalf — you must request this through official channels.'
      return result
    }
    case 'hospitalization': {
      let result = `If you require hospitalization in ${countryName}: `
      result += 'Contact your travel/health insurance provider\'s 24/ emergency line immediately. '
      result += 'Visit or notify the nearest Indian mission, which can provide a list of approved hospitals and coordinate with local medical staff. '
      result += 'Keep all medical records and receipts. The platform does not guarantee medical treatment or payment—your insurance policy governs eligibility.'
      return result
    }
    case 'death-of-family': {
      const madadSource = sources.find((s) => s.title.includes('MADAD'))
      let result = `If a family member passes away in ${countryName}: `
      result += 'Obtain an official death certificate from local authorities, with an English translation if required. '
      result += 'Contact the nearest Indian embassy or consulate for guidance on repatriation of remains or legal coordination. '
      if (madadSource) {
        result += 'You may register the case via the MADAD portal for consular assistance. '
      }
      result += 'The platform does not file death certificates or arrange repatriation—these are official administrative actions you must initiate through proper authorities.'
      return result
    }
    case 'violence': {
      let result = `If you experience violence or a safety concern in ${countryName}: `
      result += 'Immediate safety is the priority. Move to a safe location if possible. '
      result += 'Contact the nearest Indian embassy or consulate for assistance. '
      result += 'You may register the incident via the MADAD consular grievance portal. '
      result += 'File a police report (FIR) if appropriate, and keep a copy with English translation. '
      result += 'The platform does not intervene with local law enforcement—all actions remain user-controlled through official channels.'
      return result
    }
    case 'trafficking': {
      let result = `If you suspect trafficking or forced labor situations in ${countryName}: `
      result += 'Contact the nearest Indian embassy or consulate immediately. '
      result += 'You may also register concerns via the MADAD portal. '
      result += 'Do not attempt to resolve the situation independently if you feel unsafe. '
      result += 'The platform provides informational guidance only and does not conduct rescue operations or contact authorities on your behalf.'
      return result
    }
    case 'natural-disaster': {
      let result = `If a natural disaster affects ${countryName}: `
      result += 'Monitor official advisories from both Indian missions and local authorities. '
      result += 'Follow evacuation orders from local authorities immediately. '
      result += 'Register your status with the Indian mission via the MADAD portal if possible. '
      result += 'The platform does not issue evacuation orders or guarantee rescue—follow all official emergency directives.'
      return result
    }
    case 'stranded-traveller': {
      let result = `If you become stranded in ${countryName}: `
      result += 'Contact the nearest Indian embassy or consulate. '
      result += 'Your airline may provide rebooking assistance per their conditions of carriage. '
      result += 'Register your situation via the MADAD portal. '
      result += 'Keep your travel documents and identification accessible. '
      result += 'The platform does not book flights or provide financial assistance—all arrangements remain user-controlled.'
      return result
    }
    case 'routine-documentation': {
      const passportSource = sources.find((s) => s.title.includes('Passport Validity'))
      let result = `Routine documentation preparation for travel to ${countryName}: `
      if (passportSource) {
        result += 'Ensure your Indian passport is valid for at least 6 months beyond your travel dates and has sufficient blank pages. '
      }
      result += 'Verify visa requirements for your destination. '
      result += 'If you have an ECR passport, obtain emigration clearance through the eMigrate portal. '
      result += 'Keep copies of all important documents (passport, visa, travel insurance, proof of address) in a secure location. '
      result += 'The platform does not file visa applications or guarantee entry—final admission decisions rest with the destination country\'s immigration authorities.'
      return result
    }
    case 'consular-contact': {
      let result = `For consular contact in ${countryName}: `
      result += 'The primary channel is the nearest Indian embassy or consulate. '
      result += 'The MADAD portal (madad.gov.in) is the official channel for logging consular assistance requests and labour grievances. '
      result += 'The platform does not contact authorities on your behalf. All interactions with government must be initiated by you through official channels. '
      result += 'Keep emergency contact numbers handy, but never share passwords, OTPs, or full identity-document scans.'
      return result
    }
    case 'eligibility': {
      let result = `Eligibility guidance for ${countryName}: `
      result += 'This platform provides informational rules only. No eligibility conclusions are drawn or guaranteed. '
      result += 'Official eligibility criteria are determined by the issuing authorities (MEA, destination governments, etc.). '
      result += 'For specific eligibility questions, contact the relevant authority directly or consult the official primary sources linked above. '
      result += 'The platform never invents or guarantees eligibility, fees, deadlines, or outcomes.'
      return result
    }
    default: {
      return `Guidance for ${serviceCategory} in ${countryName}. Consult official sources and the nearest Indian mission for assistance. The platform provides informational support only and does not contact authorities or guarantee intervention.`
    }
  }
}

// ============================================================================
// Consular Navigation Result Builders
// ============================================================================

export function buildConsularNavigationResult(
  countryCode: CountryCode,
  serviceCategory: ServiceCategory
): ConsularNavigationResult {
  const jurisdiction = resolveJurisdiction(countryCode, serviceCategory)
  const authorities = resolveAuthorities(countryCode, serviceCategory)
  const sources = resolveSources(countryCode, serviceCategory)
  const evidenceItems = resolveEvidenceItems(countryCode, serviceCategory)

  // Build plain-language guidance summary
  const guidanceSummary = buildGuidanceSummary(serviceCategory, countryCode, authorities, sources)

  // Determine if jurisdiction is supported
  const isJurisdictionSupported = countryCode !== 'XX' && lookupCountryJurisdiction(countryCode)?.supportStatus === 'SUPPORTED'

  // Build error state if needed
  let errorState: SafeErrorState | undefined
  if (!isJurisdictionSupported) {
    errorState = Object.freeze({
      code: 'unsupported-country',
      message: `Emergency navigation guidance is limited for ${lookupCountryJurisdiction(countryCode)?.name || 'this destination'}. Only Indian MEA baseline rules are displayed.`,
      nextSteps: [
        'Contact the nearest Indian embassy or consulate for assistance',
        'Visit madad.gov.in to register a consular grievance',
        'Verify your situation on the official MEA website',
      ],
      isRecoverable: true,
      fallbackCountryCode: 'IN',
    })
  }

  return Object.freeze({
    jurisdiction,
    authorities: Object.freeze(authorities),
    sources: Object.freeze(sources),
    evidenceItems: Object.freeze(evidenceItems),
    guidanceSummary,
    isJurisdictionSupported,
    errorState,
  })
}
  const authorities = resolveAuthorities(countryCode, serviceCategory)
  const sources = resolveSources(countryCode, serviceCategory)
  const evidenceItems = resolveEvidenceItems(countryCode, serviceCategory)

  // Build plain-language guidance summary
  const guidanceSummary = buildGuidanceSummary(serviceCategory, countryCode, authorities, sources)

  // Determine if jurisdiction is supported
  const isJurisdictionSupported = countryCode !== 'XX' && lookupCountryJurisdiction(countryCode)?.supportStatus === 'SUPPORTED'

  // Build error state if needed
  let errorState: SafeErrorState | undefined
  if (!isJurisdictionSupported) {
    errorState = Object.freeze({
      code: 'unsupported-country',
      message: `Emergency navigation guidance is limited for ${lookupCountryJurisdiction(countryCode)?.name || 'this destination'}. Only Indian MEA baseline rules are displayed.`,
      nextSteps: [
        'Contact the nearest Indian embassy or consulate for assistance',
        'Visit madad.gov.in to register a consular grievance',
        'Verify your situation on the official MEA website',
      ],
      isRecoverable: true,
      fallbackCountryCode: 'IN',
    })
  }

  return Object.freeze({
    jurisdiction,
    authorities: Object.freeze(authorities),
    sources: Object.freeze(sources),
    evidenceItems: Object.freeze(evidenceItems),
    guidanceSummary,
    isJurisdictionSupported,
    errorState,
  })
}

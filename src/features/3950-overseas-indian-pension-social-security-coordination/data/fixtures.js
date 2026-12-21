/**
 * Fixture data for Overseas Indian Pension, EPF and Social Security Contribution
 * Coordination Guide (#3950).
 *
 * Includes:
 * - Multiple countries with varying agreement statuses
 * - Different account types (EPF, EPS, NRI scenarios)
 * - Various residency statuses
 * - Conflicting source scenarios
 * - Error and offline states
 *
 * Strict Non-Inference Rule:
 * Missing fees, deadlines, financial guarantees, or eligibility conclusions
 * remain `null` and must be surfaced as unavailable/unconfirmed — never invented.
 */

import {
  RESIDENCY_STATUS,
  PENSION_CATEGORY,
  AUTHORITY_TYPE,
  WORKFLOW_STATE,
  createCountryIdentifierModel,
  createAgreementProvenanceModel,
  createEvidenceDocumentModel,
  createWorkflowStepModel,
  GLOSSARY_TERMS,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
} from '../overseasIndianPensionModels.js';
import {
  EPFO_OFFICIAL_SOURCES,
  BILATERAL_SSA_SOURCES,
  RBI_FEMA_SOURCES,
  GLOSSARY_TERMS as GLOSSARY_TERMS2,
} from '../../features/3950-overseas-indian-pension-social-security-coordination/sources/officialSources.js';

// ---------------------------------------------------------------------------
// Residency Status Fixtures
// ---------------------------------------------------------------------------

export const RESIDENCY_FIXTURES = Object.freeze({

  INDIA_BASED: {
    id: 'res_india_based',
    residencyStatus: RESIDENCY_STATUS.INDIA_BASED,
    label: 'Based in India',
    description: 'Resident of India for tax and social security purposes',
    epfStatus: 'Active EPF account with UAN',
    epsEligibility: 'Eligible for EPS after 10+ years service',
    guidanceScope: 'India-only EPF/EPS rules and schemes',
  },

  NRI_UAE: {
    id: 'res_nri_uae',
    residencyStatus: RESIDENCY_STATUS.NRI,
    label: 'NRI - United Arab Emirates',
    description: 'Indian citizen residing in UAE for employment',
    epfStatus: 'EPF account maintained with UAN',
    epsEligibility: 'EPS eligibility depends on totalization via SSA (if applicable)',
    guidanceScope: 'India-UAE SSA coordination + RBI/FEMA NRE/NRO rules',
  },

  NRI_USA: {
    id: 'res_nri_usa',
    residencyStatus: RESIDENCY_STATUS.NRI,
    label: 'NRI - United States',
    description: 'Indian citizen residing in USA',
    epfStatus: 'EPF account maintained with UAN',
    epsEligibility: 'No SSA between India and USA; EPF/EPS coordination not available via totalization',
    guidanceScope: 'USA rules directly; India EPF/EPS rules apply for home country accounts',
  },

  DUAL_RESIDENT: {
    id: 'res_dual',
    residencyStatus: RESIDENCY_STATUS.DUAL_RESIDENT,
    label: 'Dual Resident',
    description: 'Resident for tax purposes in both India and a foreign country',
    epfStatus: 'EPF account maintained',
    epsEligibility: 'Determined per applicable SSA or domestic rules',
    guidanceScope: 'RBI/FEMA residency determination + applicable SSA terms',
  },

});

// ---------------------------------------------------------------------------
// Country Fixtures with Agreement Status
// ---------------------------------------------------------------------------

export const COUNTRIFixtures = Object.freeze({

  // Country WITH a Bilateral SSA Agreement
  BELGIUM: {
    id: 'country_belgium',
    name: 'Belgium',
    officialName: 'Kingdom of Belgium',
    agreementStatus: 'with_agreement',
    ssaAgreement: {
      agreementId: 'ssa_india_belgium',
      countryId: 'country_belgium',
      countryName: 'Belgium',
      agreementType: 'Bilateral Social Security Agreement',
      effectiveDate: '2009-01-01',
      lastVerified: '2024-01-15',
      issuingAuthorities: [
        { name: 'Ministry of External Affairs (India)', role: 'India' },
        { name: 'Belgian Federal Public Service Employment, Labour and Social Dialogue', role: 'Belgium' },
      ],
      canonicalUrls: ['https://www.mea.gov.in/', 'https://www.employment.belgium.be'],
      keyProvisions: [
        'Totalization: Aggregation of contribution periods for pension eligibility',
        'Export of Pension: Allowed under specific conditions',
        'Coordination: EPF/EPS contributions coordinated per agreement terms',
      ],
      contributionCoordination: {
        epfContributions: 'Coordinated per agreement terms',
        epsPension: 'Eligibility per agreement terms (typically 10+ years service)',
        pensionExport: 'Allowed under specific conditions per agreement',
      },
      pensionPortability: 'Portable between India and Belgium per SSA terms',
      staleWarning: null,
      agreementSource: {
        title: 'India-Belgium Bilateral Social Security Agreement',
        publisher: 'Ministry of External Affairs (India) / Belgian Federal Public Service Employment',
        url: 'https://www.mea.gov.in/',
        documentRef: 'SSA Notification',
        publishedAt: '2008-12-12',
        verifiedAt: '2024-01-15',
      },
    },
    canonicalUrl: 'https://www.mea.gov.in/',
    lastAgreementVerified: '2024-01-15',
    isAgreementStale: false,
  },

  // Country WITHOUT a Bilateral SSA Agreement
  UNITED_STATES: {
    id: 'country_usa',
    name: 'United States',
    officialName: 'United States of America',
    agreementStatus: 'without_agreement',
    ssaAgreement: null,
    canonicalUrl: 'https://www.mea.gov.in/',
    lastAgreementVerified: '2024-01-15',
    isAgreementStale: false,
    note: 'No Bilateral Social Security Agreement in place. '
          'EPF/EPS contributions abroad handled per US rules. '
          'Totalization benefits not available. '
          'NRI must coordinate directly with US Social Security Administration.',
  },

  // Another country without agreement
  CANADA: {
    id: 'country_canada',
    name: 'Canada',
    officialName: 'Canada',
    agreementStatus: 'without_agreement',
    ssaAgreement: null,
    canonicalUrl: 'https://www.mea.gov.in/',
    lastAgreementVerified: '2024-01-15',
    isAgreementStale: false,
    note: 'No Bilateral Social Security Agreement in place. '
          'Provincial and federal rules apply. '
          'Coordination limited to what EPFO permits under domestic rules.',
  },

  // Country WITH a agreement - another example
  GERMANY: {
    id: 'country_germany',
    name: 'Germany',
    officialName: 'Federal Republic of Germany',
    agreementStatus: 'with_agreement',
    ssaAgreement: {
      agreementId: 'ssa_india_germany',
      countryId: 'country_germany',
      countryName: 'Germany',
      agreementType: 'Bilateral Social Security Agreement',
      effectiveDate: '2011-07-01',
      lastVerified: '2024-01-15',
      issuingAuthorities: [
        { name: 'Ministry of External Affairs (India)', role: 'India' },
        { name: 'Deutsche Rentenversicherung', role: 'Germany' },
      ],
      canonicalUrls: ['https://www.mea.gov.in/', 'https://www.rentenversicherung.de'],
      keyProvisions: [
        'Totalization: Aggregation of contribution periods',
        'Pension Portability: Between India and Germany',
        'Coordination of EPF/EPS contributions',
      ],
      contributionCoordination: {
        epfContributions: 'Coordinated per agreement',
        epsPension: 'Eligibility based on aggregated contribution years',
        pensionExport: 'Permitted under SSA conditions',
      },
      pensionPortability: 'Portable per agreement terms',
      staleWarning: null,
      agreementSource: {
        title: 'India-Germany Bilateral Social Security Agreement',
        publisher: 'Ministry of External Affairs (India) / Deutsche Rentenversicherung',
        url: 'https://www.mea.gov.in/',
        documentRef: 'SSA Notification',
        publishedAt: '2011-06-15',
        verifiedAt: '2024-01-15',
      },
    },
    canonicalUrl: 'https://www.mea.gov.in/',
    lastAgreementVerified: '2024-01-15',
    isAgreementStale: false,
  },

});

// ---------------------------------------------------------------------------
// Pension Category Fixtures (per country)
// ---------------------------------------------------------------------------

export const PENSION_CATEGORY_FIXTURES = Object.freeze({

  EPF_INDIA_ONLY: {
    id: 'cat_epf_india',
    pensionCategory: PENSION_CATEGORY.EPF,
    label: 'Employees\' Provident Fund (India)',
    applicableFor: ['india_based', 'nri'],
    description: 'EPF contributions and withdrawal rules as per EPF Scheme 1952',
    requiredDocuments: [
      createEvidenceDocumentModel({
        type: 'proof_of_uaan',
        title: 'UAN Proof',
        description: 'Document proving Universal Account Number',
        issuingAuthority: AUTHORITY_TYPE.EPFO,
        sourceUrl: EPFO_OFFICIAL_SOURCES.EPFO_MEMBER_PORTAL.url,
      }),
    ],
    sourceReferences: [EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952],
    stalenessCheck: {
      lastVerified: EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952.verifiedAt,
      isStale: () => EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952.isStale(),
    },
  },

  EPS_INDIA_ONLY: {
    id: 'cat_eps_india',
    pensionCategory: PENSION_CATEGORY.EPS,
    label: 'Employees\' Pension Scheme (India)',
    applicableFor: ['india_based'],
    description: 'EPS pension eligibility and withdrawal per EPS Scheme 1995',
    applicableCondition: '10+ years of service',
    requiredDocuments: [
      createEvidenceDocumentModel({
        type: 'service_certificate',
        title: 'Service Certificate',
        description: 'Certificate proving 10+ years of service for EPS eligibility',
        issuingAuthority: AUTHORITY_TYPE.EPFO,
      }),
    ],
    sourceReferences: [EPFO_OFFICIAL_SOURCES.EPS_SCHEME_1995],
    stalenessCheck: {
      lastVerified: EPFO_OFFICIAL_SOURCES.EPS_SCHEME_1995.verifiedAt,
      isStale: () => EPFO_OFFICIAL_SOURCES.EPS_SCHEME_1995.isStale(),
    },
  },

  OVERSEAS_COORDINATION_BELGIUM: {
    id: 'cat_overseas_belgium',
    pensionCategory: PENSION_CATEGORY.OVERSEAS_COORDINATION,
    label: 'Overseas Coordination - Belgium',
    applicableFor: ['nri'],
    description: 'EPF/EPS coordination between India and Belgium via Bilateral SSA',
    applicableCondition: 'Must have contributed in both India and Belgium',
    requiredDocuments: [
      createEvidenceDocumentModel({
        type: 'epf_account_statement',
        title: 'EPF Account Statement',
        description: 'Statement showing EPF contributions and service period in India',
        issuingAuthority: AUTHORITY_TYPE.EPFO,
        sourceUrl: EPFO_OFFICIAL_SOURCES.EPFO_MEMBER_PORTAL.url,
      }),
      createEvidenceDocumentModel({
        type: 'foreign_service_certificate',
        title: 'Foreign Service Certificate',
        description: 'Certificate from Belgian employer showing contribution period',
        issuingAuthority: AUTHORITY_TYPE.FOREIGN_SSA,
        sourceUrl: BILATERAL_SSA_SOURCES.SSA_INFO_INDIA.canonicalUrl,
      }),
    ],
    sourceReferences: [BILATERAL_SSA_SOURCES.SSA_INFO_INDIA, EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952],
    stalenessCheck: {
      lastVerified: BILATERAL_SSA_SOURCES.SSA_INFO_INDIA.verifiedAt,
      isStale: () => BILATERAL_SSA_SOURCES.SSA_INFO_INDIA.isStale(),
    },
  },

  OVERSEAS_COORDINATION_NO_AGREEMENT: {
    id: 'cat_overseas_no_agg',
    pensionCategory: PENSION_CATEGORY.OVERSEAS_COORDINATION,
    label: 'Overseas Coordination - No Agreement',
    applicableFor: ['nri'],
    description: 'EPF/EPS coordination when no Bilateral SSA exists between India and destination country',
    applicableCondition: 'Destination country has no SSA with India',
    requiredDocuments: [
      createEvidenceDocumentModel({
        type: 'epf_account_statement',
        title: 'EPF Account Statement',
        description: 'Statement showing EPF contributions in India',
        issuingAuthority: AUTHORITY_TYPE.EPFO,
        sourceUrl: EPFO_OFFICIAL_SOURCES.EPFO_MEMBER_PORTAL.url,
      }),
      // No foreign SSA document needed - rules differ
    ],
    sourceReferences: [EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952],
    stalenessCheck: {
      lastVerified: EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952.verifiedAt,
      isStale: () => EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952.isStale(),
    },
    // Flag that no SSA coordination is available
    noSsaCoordination: true,
  },

});

// ---------------------------------------------------------------------------
// Workflow State Fixtures
// ---------------------------------------------------------------------------

export const WORKFLOW_FIXTURES = Object.freeze({

  // Full journey from selection to completion
  COMPLETE_JOURNEY: {
    id: 'wf_complete',
    state: WORKFLOW_STATE.COMPLETED,
    residencyStatus: RESIDENCY_STATUS.NRI,
    country: COUNTRIFixtures.BELGIUM,
    countryAgreementStatus: 'with_agreement',
    pensionCategory: PENSION_CATEGORY.OVERSEAS_COORDINATION,
    authorities: [
      EPFO_AUTHORITIES.EPFO_REGIONAL_COMMISSIONER,
      // FOREIGN_SSA_AUTHORITIES.belgium_ssa, // Would be populated if available
    ],
    sources: [
      EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952,
      EPFO_OFFICIAL_SOURCES.EPS_SCHEME_1995,
      BILATERAL_SSA_SOURCES.SSA_INFO_INDIA,
    ],
    evidence: [
      createEvidenceDocumentModel({
        type: 'proof_of_uaan',
        title: 'UAN Card',
        description: 'Copy of UAN card showing account number',
        issuingAuthority: AUTHORITY_TYPE.EPFO,
      }),
      createEvidenceDocumentModel({
        type: 'service_certificate',
        title: 'Belgian Employment Certificate',
        description: 'Certificate from previous employer in Belgium',
        issuingAuthority: AUTHORITY_TYPE.FOREIGN_SSA,
      }),
    ],
    notes: 'User has EPF account in India and worked in Belgium. '
           'SSA coordination applies. All sources verified within staleness threshold.',
    lastUpdated: new Date().toISOString().split('T')[0],
  },

  // Error state journey
  ERROR_JOURNEY: {
    id: 'wf_error',
    state: WORKFLOW_STATE.ERROR,
    residencyStatus: RESIDENCY_STATUS.UNKNOWN,
    country: null,
    pensionCategory: PENSION_CATEGORY.EPF,
    authorities: [],
    sources: [],
    evidence: [],
    notes: 'Missing required selections: residency status and country',
    lastUpdated: new Date().toISOString().split('T')[0],
  },

  // Offline state journey
  OFFLINE_JOURNEY: {
    id: 'wf_offline',
    state: WORKFLOW_STATE.OFFLINE,
    residencyStatus: RESIDENCY_STATUS.INDIA_BASED,
    country: null,
    pensionCategory: PENSION_CATEGORY.EPF,
    authorities: [EPFO_AUTHORITIES.EPFO_REGIONAL_COMMISSIONER],
    sources: [EPFO_OFFICIAL_SOURCES.EPF_SCHEME_1952],
    evidence: [],
    notes: 'Offline mode: guidance available from locally stored sources. '
           'Some features may be limited without network access.',
    lastUpdated: new Date().toISOString().split('T')[0],
  },

  // Empty/initial state
  INITIAL_STATE: {
    id: 'wf_initial',
    state: WORKFLOW_STATE.IDLE,
    residencyStatus: RESIDENCY_STATUS.UNKNOWN,
    country: null,
    countryAgreementStatus: COUNTRY_AGREEMENT_STATUS.UNKNOWN,
    pensionCategory: PENSION_CATEGORY.EPF,
    authorities: [],
    sources: [],
    evidence: [],
    notes: 'Starting a new guidance session. Select residency status, country, and purpose.',
    lastUpdated: null,
  },

});

// ---------------------------------------------------------------------------
// conflicting sources fixture
// ---------------------------------------------------------------------------

export const CONFLICTING_SOURCES_FIXTURE = Object.freeze({

  id: 'conflict_sample',
  scenario: 'Conflicting sources for EPF contribution period',
  description: 'Two official sources provide different contribution period dates for the same period',
  resolution: 'Prioritize the more recently verified source; flag for reviewer attention',
  sources: [
    {
      title: 'EPF Scheme 1952 - Original Notification',
      publisher: 'Ministry of Labour and Employment',
      url: 'https://www.epfindia.gov.in',
      publishedAt: '1952-03-01',
      verifiedAt: '2020-05-10',
      // This is older
    },
    {
      title: 'EPF Scheme 1952 - Amended Notification',
      publisher: 'Ministry of Labour and Employment',
      url: 'https://www.epfindia.gov.in',
      publishedAt: '2018-07-23',
      verifiedAt: '2024-01-15',
      // This is newer and more recently verified
    },
  ],
  resolvedSource: {
    title: 'EPF Scheme 1952 - Amended Notification',
    publisher: 'Ministry of Labour and Employment',
    url: 'https://www.epfindia.gov.in',
    publishedAt: '2018-07-23',
    verifiedAt: '2024-01-15',
  },
  reviewerNote: 'Newer verified source (2024) supersedes older verification (2020). No change to contribution rules detected.',

});

// ---------------------------------------------------------------------------
// Glossary fixture
// ---------------------------------------------------------------------------

export const GLOSSARY_FIXTURES = Object.freeze({

  terms: GLOSSARY_TERMS,
  terms2: GLOSSARY_TERMS2,

});

// ---------------------------------------------------------------------------
// Export all fixtures
// ---------------------------------------------------------------------------

export type {
  RESIDENCY_FIXTURES,
  COUNTRIFixtures,
  PENSION_CATEGORY_FIXTURES,
  WORKFLOW_FIXTURES,
  CONFLICTING_SOURCES_FIXTURE,
  GLOSSARY_FIXTURES,
};
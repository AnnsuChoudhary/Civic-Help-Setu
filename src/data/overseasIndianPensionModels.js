/**
 * Typed models for Overseas Indian Pension, EPF and Social Security Contribution Coordination Guide (#3950).
 *
 * Covers:
 * - Residency status (India-based, NRI, dual-resident, etc.)
 * - Country with agreement status (bilateral social security agreement)
 * - Transaction/pension category (EPF, EPS, pension, contribution coordination)
 * - Authority (EPFO, foreign social security authority, RBI, FEMA)
 * - Evidence documents
 * - Source provenance (official primary sources)
 * - Workflow state (save/resume, in-progress, completed, etc.)
 *
 * Strict Non-Inference Rule:
 * Missing fees, deadlines, financial guarantees, or eligibility conclusions
 * remain `null` and must be surfaced as unavailable/unconfirmed — never invented.
 */

// Staleness threshold for source verification (in days)
const DEFAULT_STALENESS_THRESHOLD_DAYS = 180;

// ---------------------------------------------------------------------------
// Residency Status
// ---------------------------------------------------------------------------

/** @enum {string} */
const RESIDENCY_STATUS = {
  INDIA_BASED: 'india_based',
  NRI: 'nri', // Non-Resident Indian
  DUAL_RESIDENT: 'dual_resident',
  UNKNOWN: 'unknown',
};

/** @enum {object} */
const RESIDENCY_STATUS_LABELS = {
  [RESIDENCY_STATUS.INDIA_BASED]: {
    label: 'Based in India',
    description: 'Resident of India for tax and social security purposes',
  },
  [RESIDENCY_STATUS.NRI]: {
    label: 'Non-Resident Indian (NRI)',
    description: 'Indian citizen residing outside India for employment or other purposes',
  },
  [RESIDENCY_STATUS.DUAL_RESIDENT]: {
    label: 'Dual Resident',
    description: 'Resident for tax purposes in both India and a foreign country',
  },
  [RESIDENCY_STATUS.UNKNOWN]: {
    label: 'Unknown',
    description: 'Residency status not yet determined',
  },
};

/** @returns {import('../overseasIndianPensionModels.js').RESIDENCY_STATUS} */
function getResidencyStatus(value) {
  const valid = Object.values(RESIDENCY_STATUS);
  return valid.includes(value) ? value : RESIDENCY_STATUS.UNKNOWN;
}

// ---------------------------------------------------------------------------
// Country with Agreement Status
// ---------------------------------------------------------------------------

/** @enum {string} */
const COUNTRY_AGREEMENT_STATUS = {
  WITH_AGREEMENT: 'with_agreement', // Bilateral Social Security Agreement exists
  WITHOUT_AGREEMENT: 'without_agreement', // No bilateral agreement
  UNKNOWN: 'unknown', // Agreement status not verified
};

/** @enum {string} */
const PENSION_CATEGORY = {
  EPF: 'epf', // Employees' Provident Fund
  EPS: 'eps', // Employees' Pension Scheme
  SUPERANNUATION: 'superannuation', // Superannuation/Retirement Pension
  GRATUITY: 'gratuity', // Gratuity payment
  OVERSEAS_COORDINATION: 'overseas_coordination', // Coordination across countries
  VOLUNTARY_PROVIDENT_FUND: 'voluntary_provident_fund',
};

/** @enum {object} */
const PENSION_CATEGORY_LABELS = {
  [PENSION_CATEGORY.EPF]: {
    label: "Employees' Provident Fund (EPF)",
    description: 'Voluntary/instalment savings fund for retirement; portable across employers and with international coordination.',
  },
  [PENSION_CATEGORY.EPS]: {
    label: "Employees' Pension Scheme (EPS)",
    description: 'Pension component of EPF for employees meeting eligibility (typically 10+ years service).',
  },
  [PENSION_CATEGORY.SUPERANNUATION]: {
    label: 'Superannuation/Retirement Pension',
    description: 'Employer-sponsored pension; governed by establishment-specific rules and/or bilateral agreements.',
  },
  [PENSION_CATEGORY.GRATUITY]: {
    label: 'Gratuity',
    description: 'Lump-sum payment upon termination or retirement; governed by payment act and/or agreement.',
  },
  [PENSION_CATEGORY.OVERSEAS_COORDINATION]: {
    label: 'Overseas Contribution Coordination',
    description: 'Coordination of EPF/EPS contributions and pension entitlements across borders via bilateral agreements.',
  },
  [PENSION_CATEGORY.VOLUNTARY_PROVIDENT_FUND]: {
    label: 'Voluntary Provident Fund',
    description: 'Additional voluntary EPF contributions; rules may differ for NRIs.',
  },
};

/** @enum {string} */
const AUTHORITY_TYPE = {
  EPFO: 'epfo', // Employees' Provident Fund Organisation (India)
  FOREIGN_SSA: 'foreign_ssa', // Foreign Social Security Authority
  RBI: 'rbi', // Reserve Bank of India (FEMA matters)
  FEMA: 'fema', // Foreign Exchange Management Act
  UNKNOWN: 'unknown',
};

/** @enum {object} */
const AUTHORITY_TYPE_LABELS = {
  [AUTHORITY_TYPE.EPFO]: {
    label: "Employees' Provident Fund Organisation (EPFO)",
    jurisdiction: 'India',
    website: 'https://www.epfindia.gov.in',
  },
  [AUTHORITY_TYPE.FOREIGN_SSA]: {
    label: 'Foreign Social Security Authority',
    jurisdiction: 'Foreign Country',
    description: 'Social security authority of the destination country with which India has a Bilateral Social Security Agreement.',
  },
  [AUTHORITY_TYPE.RBI]: {
    label: 'Reserve Bank of India (RBI)',
    jurisdiction: 'India',
    description: 'RBI/FEMA regulations governing external accounts, remittances, and overseas investments.',
  },
  [AUTHORITY_TYPE.FEMA]: {
    label: 'Foreign Exchange Management Act (FEMA)',
    jurisdiction: 'India',
    description: 'FEMA regulations applicable to NRIs, overseas accounts, and repatriation of pension contributions.',
  },
  [AUTHORITY_TYPE.UNKNOWN]: {
    label: 'Unknown Authority',
    description: 'Authority not yet identified or verified.',
  },
};

// ---------------------------------------------------------------------------
// Evidence Document Model
// ---------------------------------------------------------------------------

/**
 * Builds an Evidence Document model.
 * @param {object} input
 * @param {string} [input.id] - Document ID
 * @param {string} [input.type] - Document type (e.g., 'proof_of_residency', 'epf_account_statement')
 * @param {string} [input.title] - Document title
 * @param {string} [input.description] - Description
 * @param {string} [input.issuingAuthority] - Authority type
 * @param {string} [input.sourceUrl] - Official source URL
 * @param {string} [input.lastVerifiedAt] - Last verification date
 * @param {number} [input.stalenessThresholdDays] - Staleness threshold in days
 * @param {boolean} [input.isDigitallySigned] - Whether digitally signed
 * @param {string} [input.notes] - Additional notes
 * @returns {import('../overseasIndianPensionModels.js').EvidenceDocument}
 */
function createEvidenceDocumentModel(input = {}) {
  const type = input.type || 'unknown';
  const title = input.title || 'Untitled Document';
  const description = input.description || '';
  const issuingAuthority = input.issuingAuthority || AUTHORITY_TYPE.UNKNOWN;
  const requiredFor = input.requiredFor || [];
  const sourceUrl = input.sourceUrl || null;
  const lastVerifiedAt = input.lastVerifiedAt || null;
  const stalenessThresholdDays =
    input.stalenessThresholdDays !== undefined ? input.stalenessThresholdDays : DEFAULT_STALENESS_THRESHOLD_DAYS;
  const isDigitallySigned = input.isDigitallySigned !== undefined ? input.isDigitallySigned : false;
  const notes = input.notes || '';

  /**
   * Checks if the evidence document is stale based on last verification date.
   * @returns {boolean} - True if stale (beyond threshold) or never verified
   */
  function isStale() {
    if (!lastVerifiedAt) return true; // Never verified
    const lastVerified = new Date(lastVerifiedAt);
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    return diffDays > stalenessThresholdDays;
  }

  return Object.freeze({
    id: input.id || 'evidence-unlisted',
    type,
    title,
    description,
    issuingAuthority,
    requiredFor: Object.freeze(requiredFor),
    sourceUrl,
    lastVerifiedAt,
    stalenessThresholdDays,
    isDigitallySigned,
    notes,
    isStale,
  });
}

// ---------------------------------------------------------------------------
// Source Provenance Model (Official Primary Source)
// ---------------------------------------------------------------------------

/**
 * Builds an Official Source Provenance model.
 * Every material rule must link to an official source with:
 * - Issuing authority
 * - Effective date
 * - Last-verified date
 * - Canonical URL
 * @param {object} input
 * @param {string} [input.title] - Source title
 * @param {string} [input.publisher] - Publishing authority
 * @param {string} [input.url] - Canonical URL (must be https:// or http://)
 * @param {string} [input.documentRef] - Document reference number
 * @param {string} [input.publishedAt] - Publication date (ISO)
 * @param {string} [input.verifiedAt] - Last verification date (ISO)
 * @param {Array} [input.supersessionHistory] - History of superseded versions
 * @returns {import('../overseasIndianPensionModels.js').SourceProvenance}
 */
function createSourceProvenanceModel(input = {}) {
  const title = input.title || 'Untitled Source';
  const publisher = input.publisher || 'Unknown';
  const url = input.url || null;
  const documentRef = input.documentRef || null;
  const publishedAt = input.publishedAt || null;
  const verifiedAt = input.verifiedAt || null;

  /** @type {Array} */
  const supersessionHistory = input.supersessionHistory
    ? input.supersessionHistory.map((item) => ({
        version: item.version || '1.0',
        documentRef: item.documentRef,
        sourceUrl: item.sourceUrl,
        publishedAt: item.publishedAt,
        verifiedAt: item.verifiedAt,
        effectiveFrom: item.effectiveFrom,
        effectiveTo: item.effectiveTo,
        changeSummary: item.changeSummary || 'Amendment details not specified.',
      }))
    : [];

  const lastVerifiedAtValue = input.lastVerifiedAt || verifiedAt;

  /**
   * Checks if the source is stale based on verification threshold.
   * @returns {boolean} - True if stale or never verified
   */
  function isStale() {
    if (!lastVerifiedAtValue) return true; // Never verified
    const lastVerified = new Date(String(lastVerifiedAtValue));
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS;
  }

  /**
   * Gets a stale warning message if the source is stale.
   * @returns {string|null} - Warning message or null if fresh
   */
  function getStaleWarning() {
    if (!lastVerifiedAtValue) return 'Source verification date not available';
    const lastVerified = new Date(String(lastVerifiedAtValue));
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`;
    }
    return null;
  }

  return Object.freeze({
    title,
    publisher,
    url,
    documentRef,
    publishedAt,
    verifiedAt: lastVerifiedAtValue,
    supersessionHistory: Object.freeze(supersessionHistory),
    lastVerifiedAt: lastVerifiedAtValue,
    stalenessThresholdDays: DEFAULT_STALENESS_THRESHOLD_DAYS,
    isStale,
    getStaleWarning,
  });
}

/**
 * Checks whether a source has a complete dated official source (URL + publishedAt + verifiedAt).
 * @param {{url?: string, publishedAt?: string, verifiedAt?: string}} record
 * @returns {boolean}
 */
function hasCompleteDatedSource(record) {
  const src = record;
  if (!src.url || !src.publishedAt || !src.verifiedAt) return false;
  try {
    const parsed = new URL(src.url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Audits a record for missing fields that must NEVER be invented.
 * @param {{}} [record] - The record to audit
 * @returns {Array<string>} - List of unavailable field names
 */
function listUnavailableContractFields(record) {
  if (!record) {
    return [
      'publishedHeadwayPeakMins',
      'firstTripTime',
      'lastTripTime',
      'slaBenchmarkNote',
      'penaltyOrFeeClause',
      'passengerRedressDeadline',
      'passengerEntitlementNote',
    ];
  }
  const fields = [];
  if (record.publishedHeadwayPeakMins === null || record.publishedHeadwayPeakMins === undefined) {
    fields.push('publishedHeadwayPeakMins');
  }
  if (!record.firstTripTime) fields.push('firstTripTime');
  if (!record.lastTripTime) fields.push('lastTripTime');
  if (!record.slaBenchmarkNote) fields.push('slaBenchmarkNote');
  if (!record.penaltyOrFeeClause) fields.push('penaltyOrFeeClause');
  if (!record.passengerRedressDeadline) fields.push('passengerRedressDeadline');
  if (!record.passengerEntitlementNote) fields.push('passengerEntitlementNote');
  return fields;
}

// ---------------------------------------------------------------------------
// Workflow State
// ---------------------------------------------------------------------------

/** @enum {string} */
const WORKFLOW_STATE = {
  IDLE: 'idle',
  SELECTING_RESIDENCY: 'selecting_residency',
  SELECTING_COUNTRY: 'selecting_country',
  SELECTING_PURPOSE: 'selecting_purpose',
  VIEWING_GUIDANCE: 'viewing_guidance',
  SAVING_PROGRESS: 'saving_progress',
  EXPORTING: 'exporting',
  COMPLETED: 'completed',
  ERROR: 'error',
  OFFLINE: 'offline',
};

/** @enum {object} */
const WORKFLOW_STATE_LABELS = {
  [WORKFLOW_STATE.IDLE]: {
    label: 'Ready',
    description: 'Start a new guidance session',
  },
  [WORKFLOW_STATE.SELECTING_RESIDENCY]: {
    label: 'Select Residency Status',
    description: 'Indicate whether you are based in India, an NRI, or a dual resident',
  },
  [WORKFLOW_STATE.SELECTING_COUNTRY]: {
    label: 'Select Country',
    description: 'Choose the country you have worked in or are connected to',
  },
  [WORKFLOW_STATE.SELECTING_PURPOSE]: {
    label: 'Select Purpose',
    description: 'Choose the relevant pension or social security category',
  },
  [WORKFLOW_STATE.VIEWING_GUIDANCE]: {
    label: 'View Guidance',
    description: 'Receive scoped guidance based on your selections',
  },
  [WORKFLOW_STATE.SAVING_PROGRESS]: {
    label: 'Saving Progress',
    description: 'Your guidance progress is being saved',
  },
  [WORKFLOW_STATE.EXPORTING]: {
    label: 'Exporting',
    description: 'Generating printable checklist or exportable timeline',
  },
  [WORKFLOW_STATE.COMPLETED]: {
    label: 'Completed',
    description: 'Your guidance session is complete',
  },
  [WORKFLOW_STATE.ERROR]: {
    label: 'Error',
    description: 'An error occurred. Please try again.',
  },
  [WORKFLOW_STATE.OFFLINE]: {
    label: 'Offline',
    description: 'Guidance available in offline mode',
  },
};

/**
 * Builds a Workflow Step model representing a step in the user journey.
 * @param {object} input
 * @param {string} [input.id] - Step ID
 * @param {string} [input.title] - Step title
 * @param {string} [input.description] - Step description
 * @param {string} [input.state] - Workflow state
 * @param {string} [input.residencyStatus] - Residency status
 * @param {object} [input.country] - Country identifier
 * @param {string} [input.countryAgreementStatus] - Agreement status
 * @param {string} [input.pensionCategory] - Pension category
 * @param {Array} [input.authorities] - Authority models
 * @param {Array} [input.sources] - Source provenance models
 * @param {Array} [input.evidence] - Evidence document models
 * @param {string} [input.notes] - Notes
 * @param {string} [input.lastUpdated] - Last updated date
 * @returns {import('../overseasIndianPensionModels.js').WorkflowStep}
 */
function createWorkflowStepModel(input = {}) {
  const state = input.state || WORKFLOW_STATE.IDLE;

  /** @type {string} */
  const residencyStatus = input.residencyStatus
    ? Object.values(RESIDENCY_STATUS).includes(input.residencyStatus)
      ? input.residencyStatus
      : RESIDENCY_STATUS.UNKNOWN
    : RESIDENCY_STATUS.UNKNOWN;

  /** @type {{agreementStatus: string, country: object|null, canonicalUrl: string|null, isStale: () => boolean}}|null */
  let country = null;
  if (input.country) {
    country = Object.freeze({
      agreementStatus: input.country.agreementStatus || COUNTRY_AGREEMENT_STATUS.UNKNOWN,
      country: input.country.name || 'Unknown',
      canonicalUrl: input.country.canonicalUrl || null,
      isStale: () => {
        if (!input.country.lastAgreementVerified) return true;
        const lastVerified = new Date(input.country.lastAgreementVerified);
        const now = new Date();
        const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
        return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS;
      },
    });
  }

  /** @type {string} */
  const pensionCategory = input.pensionCategory
    ? Object.values(PENSION_CATEGORY).includes(input.pensionCategory)
      ? input.pensionCategory
      : PENSION_CATEGORY.EPF
    : PENSION_CATEGORY.EPF;

  /** @type {Array} */
  const authorities = input.authorities || [];

  /** @type {Array} */
  const sources = input.sources || [];

  /** @type {Array} */
  const evidence = input.evidence || [];

  /**
   * Checks if this workflow step is complete (has required fields).
   * A step is complete if residency, country, and purpose are all set.
   * @returns {boolean}
   */
  function isComplete() {
    return (
      residencyStatus !== RESIDENCY_STATUS.UNKNOWN
      && country !== null
      && pensionCategory !== PENSION_CATEGORY.OVERSEAS_COORDINATION
    );
  }

  /** @type {string} */
  const lastUpdated = input.lastUpdated || null;

  return Object.freeze({
    id: input.id || 'step-unlisted',
    title: input.title || 'Untitled Step',
    description: input.description || '',
    state,
    residencyStatus,
    country,
    pensionCategory,
    authorities: Object.freeze(authorities),
    sources: Object.freeze(sources),
    evidence: Object.freeze(evidence),
    notes: input.notes || '',
    isComplete,
    lastUpdated,
  });
}

// ---------------------------------------------------------------------------
// Country Identifier Model
// ---------------------------------------------------------------------------

/**
 * Builds a Country Identifier model for the guide.
 * @param {object} input
 * @param {string} [input.id] - Country ID
 * @param {string} [input.name] - Country name
 * @param {string} [input.officialName] - Official country name
 * @param {'with_agreement'|'without_agreement'|'unknown'} [input.agreementStatus] - Agreement status
 * @param {object|null} [input.ssaAgreement] - SSA agreement details
 * @param {object|null} [input.agreementSource] - Agreement source provenance
 * @param {string} [input.canonicalUrl] - Canonical URL for agreement source
 * @param {string} [input.lastAgreementVerified] - Last agreement verification date
 * @returns {import('./overseasIndianPensionModels.js').CountryIdentifier}
 */
function createCountryIdentifierModel(input = {}) {
  const agreementStatus = Object.values(COUNTRY_AGREEMENT_STATUS).includes(input.agreementStatus)
    ? input.agreementStatus
    : COUNTRY_AGREEMENT_STATUS.UNKNOWN;

  const ssaAgreement = input.ssaAgreement || null;
  const agreementSource = input.agreementSource || null;

  /** @type {string|null} */
  let canonicalUrl = input.canonicalUrl || null;

  /** @type {string|null} */
  let lastAgreementVerified = input.lastAgreementVerified || null;

  /**
   * Checks if the agreement status is stale.
   * @returns {boolean}
   */
  function isAgreementStale() {
    if (!lastAgreementVerified) return true;
    const lastVerified = new Date(String(lastAgreementVerified));
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS;
  }

  return Object.freeze({
    id: input.id || 'country-unlisted',
    name: input.name || 'Unknown Country',
    officialName: input.officialName || '',
    agreementStatus,
    ssaAgreement,
    agreementSource,
    canonicalUrl,
    lastAgreementVerified,
    isAgreementStale,
  });
}

// ---------------------------------------------------------------------------
// Agreement Provenance Model
// ---------------------------------------------------------------------------

/**
 * Builds an Agreement Provenance model for a Bilateral Social Security Agreement
 * between India and a foreign country.
 * @param {object} input
 * @param {string} [input.agreementId] - Agreement ID
 * @param {string} [input.countryId] - Country ID
 * @param {string} [input.countryName] - Country name
 * @param {string} [input.agreementType] - Agreement type
 * @param {string} [input.effectiveDate] - Effective date (ISO)
 * @param {string} [input.lastVerified] - Last verification date (ISO)
 * @param {Array} [input.issuingAuthorities] - Issuing authorities
 * @param {Array} [input.canonicalUrls] - Canonical URLs
 * @param {Array} [input.keyProvisions] - Key provisions
 * @param {object} [input.contributionCoordination] - Contribution coordination rules
 * @param {string} [input.pensionPortability] - Pension portability rules
 * @param {number} [input.stalenessThresholdDays] - Staleness threshold in days
 * @returns {import('./overseasIndianPensionModels.js').AgreementProvenance}
 */
function createAgreementProvenanceModel(input = {}) {
  const agreementId = input.agreementId || 'ssa-unlisted';
  const countryId = input.countryId || 'unknown';
  const countryName = input.countryName || 'Unknown Country';
  const agreementType = input.agreementType || 'Bilateral Social Security Agreement';
  const effectiveDate = input.effectiveDate || null;
  const lastVerified = input.lastVerified || null;

  /** @type {Array} */
  const issuingAuthorities = input.issuingAuthorities || [
    { name: 'Ministry of External Affairs (India)', role: 'India' },
    { name: 'Foreign Social Security Authority', role: 'Destination Country' },
  ];

  /** @type {Array} */
  const canonicalUrls = input.canonicalUrls || [];

  /** @type {Array} */
  const keyProvisions = input.keyProvisions || [];

  const contributionCoordination = input.contributionCoordination || null;
  const pensionPortability = input.pensionPortability || null;
  const stalenessThresholdDays =
    input.stalenessThresholdDays !== undefined ? input.stalenessThresholdDays : DEFAULT_STALENESS_THRESHOLD_DAYS;

  /**
   * Checks if the agreement is fresh (within staleness threshold).
   * @returns {boolean}
   */
  function isAgreementFresh() {
    if (!lastVerified) return false;
    const lastVerifiedDate = new Date(String(lastVerified));
    const now = new Date();
    const diffDays = (now - lastVerifiedDate) / (1000 * 60 * 60 * 24);
    return diffDays <= DEFAULT_STALENESS_THRESHOLD_DAYS;
  }

  /**
   * Gets a stale warning message if the agreement is stale.
   * @returns {string|null}
   */
  function getStaleWarning() {
    if (!lastVerified) return 'Agreement verification date not available';
    const lastVerifiedDate = new Date(String(lastVerified));
    const now = new Date();
    const diffDays = (now - lastVerifiedDate) / (1000 * 60 * 60 * 24);
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS) {
      return `Agreement data may be stale (last verified ${Math.round(diffDays)} days ago)`;
    }
    return null;
  }

  return Object.freeze({
    agreementId,
    countryId,
    countryName,
    agreementType,
    effectiveDate,
    lastVerified,
    issuingAuthorities: Object.freeze(issuingAuthorities),
    canonicalUrls: Object.freeze(canonicalUrls),
    keyProvisions: Object.freeze(keyProvisions),
    contributionCoordination,
    pensionPortability,
    stalenessThresholdDays,
    isAgreementFresh,
    getStaleWarning,
  });
}

// ---------------------------------------------------------------------------
// RBI/FEMA Regulation Models
// ---------------------------------------------------------------------------

/**
 * Model for RBI/FEMA regulations as they relate to overseas Indians' EPF/EPS accounts.
 * These are separate from the EPFO India rules and foreign SSA rules.
 */
const RBI_FEMA_REGULATIONS = {
  /** FEMA provisions relevant to NRIs and EPF/EPS */
  feMAProvisions: [],

  /** Last verification date for RBI/FEMA regulation data */
  lastVerified: null,

  /** Canonical source */
  source: {
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/',
    documentRef: null,
  },

  /**
   * Checks if the RBI/FEMA regulation data is stale.
   * @param {{lastVerified?: string}} [input]
   * @returns {boolean}
   */
  isStale: function (input = {}) {
    if (!input.lastVerified && !this.lastVerified) return true;
    const lastVerified = input.lastVerified || this.lastVerified;
    if (!lastVerified) return true;
    const lastVerifiedDate = new Date(String(lastVerified));
    const now = new Date();
    const diffDays = (now - lastVerifiedDate) / (1000 * 60 * 60 * 24);
    return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS;
  },

  /**
   * Gets a stale warning message if the RBI/FEMA data is stale.
   * @returns {string|null}
   */
  getStaleWarning: function () {
    if (!this.lastVerified) return 'RBI/FEMA regulation data verification date not available';
    const lastVerified = new Date(String(this.lastVerified));
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS) {
      return `RBI/FEMA data may be stale (last verified ${Math.round(diffDays)} days ago)`;
    }
    return null;
  },
};

// ---------------------------------------------------------------------------
// Non-Inference Policy Statement
// ---------------------------------------------------------------------------

/**
 * The strict non-inference policy for this guide.
 * All missing financial/fee/deadline/eligibility values remain null.
 * The UI must never invent or promise benefit eligibility, fee amounts,
 * deadline dates, or tax outcomes.
 * @type {object}
 */
const NON_INFERENCE_POLICY = {
  statement:
    'This portal separates official pension, EPF, and social security contribution coordination guidance from personal eligibility determinations. Missing fees, deadlines, penalty rates, compensation entitlements, or legal conclusions are never invented or inferred from incomplete records.',
  noBenefitEligibility:
    'Guidance summaries document coordination rules and official source citations for administrative review. They do not determine pension eligibility, EPF withdrawal eligibility, tax outcomes, or benefit entitlement.',
  noFinancialGuarantees:
    'No fees, penalties, interest rates, or deadlines are stated unless explicitly cited from a dated official document. Where official sources do not specify a value, the UI displays "Not stated in verified source" rather than inventing a value.',
  scopeSeparation:
    'RBI/FEMA requirements are separated from bank-specific processes. EPFO India rules are separated from foreign social security authority rules. Individual provider policies are not assumed to reflect official requirements.',
};

// ---------------------------------------------------------------------------
// Export all models/constants
// ---------------------------------------------------------------------------

/** @returns {typeof RESIDENCY_STATUS} */
function getRESIDENCY_STATUS() {
  return RESIDENCY_STATUS;
}

/** @returns {typeof RESIDENCY_STATUS_LABELS} */
function getRESIDENCY_STATUS_LABELS() {
  return RESIDENCY_STATUS_LABELS;
}

/** @returns {typeof COUNTRY_AGREEMENT_STATUS} */
function getCOUNTRY_AGREEMENT_STATUS() {
  return COUNTRY_AGREEMENT_STATUS;
}

/** @returns {typeof PENSION_CATEGORY} */
function getPENSION_CATEGORY() {
  return PENSION_CATEGORY;
}

/** @returns {typeof PENSION_CATEGORY_LABELS} */
function getPENSION_CATEGORY_LABELS() {
  return PENSION_CATEGORY_LABELS;
}

/** @returns {typeof AUTHORITY_TYPE} */
function getAUTHORITY_TYPE() {
  return AUTHORITY_TYPE;
}

/** @returns {typeof AUTHORITY_TYPE_LABELS} */
function getAUTHORITY_TYPE_LABELS() {
  return AUTHORITY_TYPE_LABELS;
}

/** @returns {typeof WORKFLOW_STATE} */
function getWORKFLOW_STATE() {
  return WORKFLOW_STATE;
}

/** @returns {typeof WORKFLOW_STATE_LABELS} */
function getWORKFLOW_STATE_LABELS() {
  return WORKFLOW_STATE_LABELS;
}

/** @returns {typeof DEFAULT_STALENESS_THRESHOLD_DAYS} */
function getDEFAULT_STALENESS_THRESHOLD_DAYS() {
  return DEFAULT_STALENESS_THRESHOLD_DAYS;
}

/** @returns {typeof createEvidenceDocumentModel} */
function getcreateEvidenceDocumentModel() {
  return createEvidenceDocumentModel;
}

/** @returns {typeof createSourceProvenanceModel} */
function getcreateSourceProvenanceModel() {
  return createSourceProvenanceModel;
}

/** @returns {typeof hasCompleteDatedSource} */
function gethasCompleteDatedSource() {
  return hasCompleteDatedSource;
}

/** @returns {typeof listUnavailableContractFields} */
function getlistUnavailableContractFields() {
  return listUnavailableContractFields;
}

/** @returns {typeof createWorkflowStepModel} */
function getcreateWorkflowStepModel() {
  return createWorkflowStepModel;
}

/** @returns {typeof RBI_FEMA_REGULATIONS} */
function getRBI_FEMA_REGULATIONS() {
  return RBI_FEMA_REGULATIONS;
}

/** @returns {typeof NON_INFERENCE_POLICY} */
function getNON_INFERENCE_POLICY() {
  return NON_INFERENCE_POLICY;
}

export {
  RESIDENCY_STATUS,
  RESIDENCY_STATUS_LABELS,
  COUNTRY_AGREEMENT_STATUS,
  PENSION_CATEGORY,
  PENSION_CATEGORY_LABELS,
  AUTHORITY_TYPE,
  AUTHORITY_TYPE_LABELS,
  WORKFLOW_STATE,
  WORKFLOW_STATE_LABELS,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  createEvidenceDocumentModel,
  createSourceProvenanceModel,
  hasCompleteDatedSource,
  listUnavailableContractFields,
  createWorkflowStepModel,
  createCountryIdentifierModel,
  createAgreementProvenanceModel,
  RBI_FEMA_REGULATIONS,
  NON_INFERENCE_POLICY,
  getRESIDENCY_STATUS,
  getRESIDENCY_STATUS_LABELS,
  getCOUNTRY_AGREEMENT_STATUS,
  getPENSION_CATEGORY,
  getPENSION_CATEGORY_LABELS,
  getAUTHORITY_TYPE,
  getAUTHORITY_TYPE_LABELS,
  getWORKFLOW_STATE,
  getWORKFLOW_STATE_LABELS,
  getDEFAULT_STALENESS_THRESHOLD_DAYS,
  getcreateEvidenceDocumentModel,
  getcreateSourceProvenanceModel,
  gethasCompleteDatedSource,
  getlistUnavailableContractFields,
  getcreateWorkflowStepModel,
  getRBI_FEMA_REGULATIONS,
  getNON_INFERENCE_POLICY,
};
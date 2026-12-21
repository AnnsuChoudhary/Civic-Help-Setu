/**
 * Country and Bilateral Social Security Agreement data for Overseas Indian Pension,
 * EPF and Social Security Contribution Coordination Guide (#3950).
 *
 * Lists countries that have Bilateral Social Security Agreements (SSAs) with India,
 * and countries that do not. Each entry includes official source references,
 * effective dates, and verification tracking.
 *
 * Strict Non-Inference Rule:
 * Missing agreement dates, contribution rates, or eligibility criteria
 * remain `null` and must be surfaced as unavailable — never invented.
 */

// ---------------------------------------------------------------------------
// Countries with Bilateral Social Security Agreements with India
// ---------------------------------------------------------------------------

/**
 * Countries that have an active Bilateral Social Security Agreement (SSA) with India.
 * These agreements coordinate social security coverage, totalization, and pension
 * coordination for individuals who have worked in both India and the respective country.
 *
 * Reference: Ministry of External Affairs, Government of India
 * and respective foreign social security authorities.
 */
export const COUNTRIES_WITH_SSA_AGREEMENT = Object.freeze([

  // Example entries - actual data will be populated with verified sources
  // {
  //   id: 'belgium',
  //   name: 'Belgium',
  //   officialName: 'Kingdom of Belgium',
  //   agreementType: 'Bilateral Social Security Agreement',
  //   effectiveDate: '2009-01-01',
  //   lastVerified: '2024-01-15',
  //   issuingAuthority: 'Ministry of External Affairs (India) / Belgian Federal Public Service Employment, Labour and Social Dialogue',
  //   canonicalUrl: 'https://www.mea.gov.in/',
  //   relatedProvisions: ['Totalization', 'Portability', 'Export of Pension'],
  //   contributionCoordination: {
    //   epfContributions: 'Coordinated per agreement terms',
    //   epsPension: 'Eligibility per agreement terms',
    //   pensionExport: 'Allowed under specific conditions',
  //  },
  //  staleWarning: null,
  //},

]);

// ---------------------------------------------------------------------------
// Countries without Bilateral Social Security Agreements
// ---------------------------------------------------------------------------

/**
 * Countries that do NOT have a Bilateral Social Security Agreement (SSA) with India.
 * Individuals who have worked in these countries must follow the destination country's
 * rules directly, and EPF/EPS coordination may not be available.
 */
export const COUNTRIES_WITHOUT_SSA_AGREEMENT = Object.freeze([

  // Example entries - actual data will be populated
  // {
  //   id: 'usa',
  //   name: 'United States',
  //   officialName: 'United States of America',
  //   agreementType: 'No Bilateral Social Security Agreement',
  //   lastVerified: '2024-01-15',
  //   issuingAuthority: 'Ministry of External Affairs (India)',
  //   canonicalUrl: 'https://www.mea.gov.in/',
  //   note: 'No SSA in place. EPF/EPS contributions abroad handled per host country rules. '
  //         'Totalization benefits not available. NRI must coordinate directly with US SSA.',
  //  },
  //],
]);

// ---------------------------------------------------------------------------
// Country Identifier Model
// ---------------------------------------------------------------------------

/**
 * Builds a Country Identifier model for the guide.
 * Used to track the user's selected country and its agreement status.
 */
export function createCountryIdentifierModel(input = {}) {
  const agreementStatus = Object.values(COUNTRY_AGREEMENT_STATUS).includes(input.agreementStatus)
    ? input.agreementStatus
    : COUNTRY_AGREEMENT_STATUS.UNKNOWN;

  return Object.freeze({
    id: input.id || 'country-unlisted',
    name: input.name || 'Unknown Country',
    officialName: input.officialName || '',
    countryCode: input.countryCode || null,
    agreementStatus,
    // The specific agreement (if any) this country has with India
    ssaAgreement: input.ssaAgreement || null, // Reference to SSA model or null
    // Official source(s) confirming the agreement status
    agreementSource: input.agreementSource || null, // Source Provenance model or null
    // Canonical URL for the official source
    canonicalUrl: input.canonicalUrl || null,
    // Last date the agreement status was verified
    lastAgreementVerified: input.lastAgreementVerified || null,
    // Staleness check for agreement status
    isAgreementStale: () => {
      if (!input.lastAgreementVerified) return true;
      const lastVerified = new Date(input.lastAgreementVerified);
      const now = new Date();
      const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
      return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS;
    },
  });
}

// ---------------------------------------------------------------------------
// Agreement Provenance Model (Bilateral Social Security Agreement details)
// ---------------------------------------------------------------------------

/**
 * Builds an Agreement Provenance model for a Bilateral Social Security Agreement
 * between India and a foreign country.
 */
export function createAgreementProvenanceModel(input = {}) {
  return Object.freeze({
    agreementId: input.agreementId || 'ssa-unlisted',
    countryId: input.countryId || 'unknown',
    countryName: input.countryName || 'Unknown Country',
    agreementType: input.agreementType || 'Bilateral Social Security Agreement',
    // Effective date of the agreement (when it came into force)
    effectiveDate: input.effectiveDate || null,
    // Last date this agreement's terms were verified/updated
    lastVerified: input.lastVerified || null,
    // Issuing authorities on both sides
    issuingAuthorities: input.issuingAuthorities || [
      { name: 'Ministry of External Affairs (India)', role: 'India' },
      { name: 'Foreign Social Security Authority', role: 'Destination Country' },
    ],
    // Canonical URLs for the agreement text/notification
    canonicalUrls: input.canonicalUrls || [],
    // Key provisions relevant to EPF/EPS coordination
    keyProvisions: input.keyProvisions || [],
    // Contribution coordination rules
    contributionCoordination: input.contributionCoordination || null,
    // Pension export/portability rules
    pensionPortability: input.pensionPortability || null,
    // Staleness threshold
    stalenessThresholdDays: input.stalenessThresholdDays !== undefined ? input.stalenessThresholdDays : DEFAULT_STALENESS_THRESHOLD_DAYS,
    // Whether the agreement terms are considered fresh
    isAgreementFresh: () => {
      if (!input.lastVerified) return false;
      const lastVerified = new Date(input.lastVerified);
      const now = new Date();
      const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
      return diffDays <= DEFAULT_STALENESS_THRESHOLD_DAYS;
    },
    // Warning if the agreement is stale or verification is pending
    staleWarning: () => {
      if (!input.lastVerified) return 'Agreement verification date not available';
      const lastVerified = new Date(input.lastVerified);
      const now = new Date();
      const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
      if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS) {
        return `Agreement data may be stale (last verified ${Math.round(diffDays)} days ago)`;
      }
      return null;
    },
  });
}

// ---------------------------------------------------------------------------
// RBI/FEMA Regulation Models
// ---------------------------------------------------------------------------

/**
 * Model for RBI/FEMA regulations as they relate to overseas Indians' EPF/EPS accounts.
 * These are separate from the EPFO India rules and foreign SSA rules.
 */
export const RBI_FEMA_REGULATIONS = Object.freeze({

  // FEMA provisions relevant to NRIs and EPF/EPS
  feMAProvisions: [

    // Example: 'FEMA 1999 Schedule III - Classification of NRIs',
    // Each entry should reference an official gazette or RBI circular
  ],

  // Last verification date for RBI/FEMA regulation data
  lastVerified: null,

  // Canonical source
  source: {
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/',
    documentRef: null, // e.g., circular number, gazette notification
  },

  // Staleness check
  isStale: () => {
    if (!arguments[0]?.lastVerified) return true;
    const lastVerified = new Date(arguments[0].lastVerified);
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS;
  },

});

// ---------------------------------------------------------------------------
// Export all models/constants
// ---------------------------------------------------------------------------

export type {
  COUNTRIES_WITH_SSA_AGREEMENT,
  COUNTRIES_WITHOUT_SSA_AGREEMENT,
  COUNTRY_AGREEMENT_STATUS,
  createCountryIdentifierModel,
  createAgreementProvenanceModel,
  RBI_FEMA_REGULATIONS,
};
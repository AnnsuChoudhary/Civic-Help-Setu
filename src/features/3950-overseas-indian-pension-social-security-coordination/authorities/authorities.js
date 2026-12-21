/**
 * Authority models for Overseas Indian Pension, EPF and Social Security Contribution
 * Coordination Guide (#3950).
 *
 * Separates:
 * - RBI/FEMA requirements from bank-specific processes
 * - EPFO India rules from foreign social security authority rules
 * - Official authorities from individual provider policies
 *
 * Strict Non-Inference Rule:
 * Missing jurisdiction, effective dates, or regulatory details
 * remain `null` and must be surfaced as unavailable — never invented.
 */

// ---------------------------------------------------------------------------
// EPFO (India) Authorities
// ---------------------------------------------------------------------------

/**
 * Authorities governing EPF, EPS, and pension matters in India.
 */
export const EPFO_AUTHORITIES = Object.freeze({

  // Regional EPFO Commissioners
  EPFO_REGIONAL_COMMISSIONER: {
    id: 'epfo_rc',
    name: 'Regional PF Commissioner',
    authorityType: 'epfo',
    jurisdiction: 'India (per region)',
    description: 'Handles EPF/EPS claims, grievances, and regional operations at the regional EPFO office',
    officialPortalUrl: 'https://www.epfindia.gov.in',
    grievanceRedressal: 'EPFiGMS portal (https://epfigms.epfindia.gov.in)',
    lastVerified: '2024-12-01',
  },

  // Head Office / HQ
  EPFO_HEAD_OFFICE: {
    id: 'epfo_hq',
    name: 'Employees\' Provident Fund Organisation',
    authorityType: 'epfo',
    jurisdiction: 'India',
    description: ' apex body for EPF/EPS policy, scheme formulation, and coordination',
    officialPortalUrl: 'https://www.epfindia.gov.in',
    grievanceRedressal: 'SCORES portal (https://scores.gov.in)',
    lastVerified: '2024-12-01',
  },

  // UAN Services
  EPFO_UAN_SERVICE: {
    id: 'epfo_uan',
    name: 'UAN Service Portal',
    authorityType: 'epfo',
    jurisdiction: 'India',
    description: 'Universal Account Number services: UAN activation, KYC, transfer claims',
    officialPortalUrl: 'https://unifiedportal-mem.epfindia.gov.in',
    grievanceRedressal: 'EPFiGMS portal',
    lastVerified: '2024-12-01',
  },

});

// ---------------------------------------------------------------------------
// Foreign Social Security Authorities
// ---------------------------------------------------------------------------

/**
 * Foreign social security authorities for countries with which India has
 * Bilateral Social Security Agreements (SSAs).
 */
export const FOREIGN_SSA_AUTHORITIES = Object.freeze({

  // Example: Belgian Federal Public Service Employment, Labour and Social Dialogue
  // {
  //   id: 'belgium_ssa',
  //   name: 'Belgian Federal Public Service Employment, Labour and Social Dialogue',
  //   authorityType: 'foreign_ssa',
  //   jurisdiction: 'Belgium',
  //   description: 'Belgian social security authority for India-Belgium SSA matters',
  //   officialPortalUrl: 'https://www.employment.belgium.be',
  //   lastVerified: '2024-12-01',
  // },

  // Example: German statutory pension insurance
  // {
  //   id: 'germany_ssa',
  //   name: 'Deutsche Rentenversicherung',
  //   authorityType: 'foreign_ssa',
  //   jurisdiction: 'Germany',
  //   description: 'German pension insurance for India-Germany SSA matters',
  //   officialPortalUrl: 'https://www.rentenversicherung.de',
  //   lastVerified: '2024-12-01',
  // },

});

// ---------------------------------------------------------------------------
// RBI/FEMA Authorities
// ---------------------------------------------------------------------------

/**
 * Reserve Bank of India and FEMA authorities relevant to NRIs and overseas
 * EPF/EPS matters.
 */
export const RBI_FEMA_AUTHORITIES = Object.freeze({

  // RBI Commissioner
  RBI_DEPUTY_GOVERNOR: {
    id: 'rbi_dg',
    name: 'RBI Deputy Governor (Policy)',
    authorityType: 'rbi',
    jurisdiction: 'India',
    description: 'Oversees RBI policies including those related to NRI accounts and overseas investments',
    officialPortalUrl: 'https://www.rbi.org.in',
    lastVerified: '2024-12-01',
  },

  // FEMA Compliance
  FEMA_CHIEF_COMMISSIONER: {
    id: 'fema_cc',
    name: 'FEMA Chief Commissioner',
    authorityType: 'fema',
    jurisdiction: 'India',
    description: 'Handles FEMA compliance, NRI account matters, and repatriation queries',
    officialPortalUrl: 'https://www.rbi.org.in/',
    lastVerified: '2024-12-01',
  },

  // RBI NRO/NRE Master Direction
  RBI_NRO_NRE_MASTER_DIRECTION: {
    id: 'rbi_nro_nre',
    name: 'RBI Master Direction on NRO/NRE Accounts',
    authorityType: 'rbi',
    jurisdiction: 'India',
    description: 'Master Direction governing NRO and NRE account operations for NRIs',
    officialPortalUrl: 'https://www.rbi.org.in/',
    lastVerified: '2024-12-01',
  },

});

// ---------------------------------------------------------------------------
// Bank/Provider Policies (Distinguished from Official Authorities)
// ---------------------------------------------------------------------------

/**
 * Note: Bank-specific policies and provider processes are explicitly
 * distinguished from official authorities. The guide never assumes
 * bank processes reflect official requirements.
 *
 * Example structure (populated as needed, never fabricated):
 * {
 *   id: 'bank-xyz',
 *   name: 'Bank Name',
 *   description: 'Bank-specific process for EPF/EPS-related services',
 *   isOfficial: false, // Distinguishes from RBI/EPFO authorities
 * },
 */

// ---------------------------------------------------------------------------
// Export all authorities
// ---------------------------------------------------------------------------

export type {
  EPFO_AUTHORITIES,
  FOREIGN_SSA_AUTHORITIES,
  RBI_FEMA_AUTHORITIES,
};
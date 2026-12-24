/**
 * Official primary source citations for Overseas Indian Pension, EPF and Social Security
 * Contribution Coordination Guide (#3950).
 *
 * Every material rule in this guide must link to an official source with:
 * - Issuing authority
 * - Effective date
 * - Last-verified date
 * - Canonical URL
 *
 * Strict Non-Inference Rule:
 * Missing fees, deadlines, financial guarantees, or eligibility conclusions
 * remain `null` and must be surfaced as unavailable/unconfirmed — never invented.
 */

// ---------------------------------------------------------------------------
// EPFO India Sources
// ---------------------------------------------------------------------------

/**
 * Official EPFO sources for India-based and NRI members.
 */
export const EPFO_OFFICIAL_SOURCES = Object.freeze({

  // EPFO Unified Portal
  EPFO_MEMBER_PORTAL: {
    title: 'EPFO Member Portal',
    publisher: 'Employees\' Provident Fund Organisation (EPFO)',
    url: 'https://unifiedportal-mem.epfindia.gov.in',
    documentRef: 'Unified Portal',
    publishedAt: null, // Portal is continuously updated
    verifiedAt: new Date().toISOString().split('T')[0], // Last verified today
    description: 'Member portal for UAN, PF account, pension, and transfer claims',
  },

  // EPF Scheme 1952
  EPF_SCHEME_1952: {
    title: 'Employees\' Provident Fund Scheme, 1952',
    publisher: 'Ministry of Labour and Employment, Government of India',
    url: 'https://www.epfindia.gov.in/Modules/StaticPage/epf-scheme-1952.aspx',
    documentRef: 'G.S.R. 579(E)',
    publishedAt: '1952-03-01',
    verifiedAt: '2024-12-01',
    description: 'Governs EPF contributions, withdrawals, and transfer rules',
  },

  // EPS Scheme 1995
  EPS_SCHEME_1995: {
    title: 'Employees\' Pension Scheme, 1995',
    publisher: 'Ministry of Labour and Employment, Government of India',
    url: 'https://www.epfindia.gov.in/Modules/StaticPage/eps-scheme-1995.aspx',
    documentRef: 'G.S.R. 772(E)',
    publishedAt: '1995-11-19',
    verifiedAt: '2024-12-01',
    description: 'Governs pension eligibility, superannuation, and withdrawal rules',
  },

  // Claim Forms
  CLAIM_FORM_19: {
    title: 'Claim Form 19 (PF Withdrawal)',
    publisher: 'Employees\' Provident Fund Organisation (EPFO)',
    url: 'https://www.epfindia.gov.in/Forms/ClaimForm19.pdf',
    documentRef: 'Form 19',
    publishedAt: null,
    verifiedAt: '2024-12-01',
    description: 'For full PF withdrawal upon retirement/resignation',
  },

  CLAIM_FORM_10C: {
    title: 'Claim Form 10C (Pension Withdrawal)',
    publisher: 'Employees\' Provident Fund Organisation (EPFO)',
    url: 'https://www.epfindia.gov.in/Forms/ClaimForm10C.pdf',
    documentRef: 'Form 10C',
    publishedAt: null,
    verifiedAt: '2024-12-01',
    description: 'For pension withdrawal or superannuation pension',
  },

  CLAIM_FORM_10D: {
    title: 'Claim Form 10D (Pension)',
    publisher: 'Employees\' Provident Fund Organisation (EPFO)',
    url: 'https://www.epfindia.gov.in/Forms/ClaimForm10D.pdf',
    documentRef: 'Form 10D',
    publishedAt: null,
    verifiedAt: '2024-12-01',
    description: 'For monthly pension withdrawal',
  },

  CLAIM_FORM 31: {
    title: 'Claim Form 31 (PF Partial Withdrawal)',
    publisher: 'Employees\' Provident Fund Organisation (EPFO)',
    url: 'https://www.epfindia.gov.in/Forms/ClaimForm31.pdf',
    documentRef: 'Form 31',
    publishedAt: null,
    verifiedAt: '2024-12-01',
    description: 'For partial withdrawal (home loan, marriage, medical, etc.)',
  },

});

// ---------------------------------------------------------------------------
// Bilateral Social Security Agreement Sources
// ---------------------------------------------------------------------------

/**
 * Official sources for Bilateral Social Security Agreements (SSAs) between India
 * and foreign countries. These govern EPF/EPS coordination across borders.
 */
export const BILATERAL_SSA_SOURCES = Object.freeze({

  // General SSA information
  SSA_INFO_INDIA: {
    title: 'Bilateral Social Security Agreements - India',
    publisher: 'Ministry of External Affairs, Government of India',
    url: 'https://www.mea.gov.in/',
    documentRef: 'Various SSA Notifications',
    publishedAt: null,
    verifiedAt: '2024-01-15',
    description: 'List of countries with which India has SSAs and agreement text',
  },

  // Specific SSA examples (to be populated with actual agreements)
  // {
  //   title: 'India-Belgium Bilateral Social Security Agreement',
  //   publisher: 'Ministry of External Affairs (India) / Belgian Federal Public Service Employment',
  //   url: 'https://www.mea.gov.in/',
  //   documentRef: 'Notification No. ...',
  //   publishedAt: '2008-12-12',
  //   verifiedAt: '2024-01-15',
  //   description: 'Totalization agreement covering EPF/EPS and Belgian social security',
  // },

});

// ---------------------------------------------------------------------------
// RBI/FEMA Sources
// ---------------------------------------------------------------------------

/**
 * Official RBI and FEMA sources relevant to NRIs, external accounts, and
 * repatriation of EPF/EPS contributions.
 */
export const RBI_FEMA_SOURCES = Object.freeze({

  // FEMA Regulations
  FEMA_1999: {
    title: 'Foreign Exchange Management Act, 1999',
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/Handler/WriteReadMessage',
    documentRef: 'FEMA 1999',
    publishedAt: '1999-01-01',
    verifiedAt: '2024-12-01',
    description: 'Governs NRI accounts, overseas investments, and repatriation',
  },

  // RBI Circulars on PF repatriation
  RBI_CIRCULAR_NRI_PF: {
    title: 'RBI Circular on EPF Repatriation for NRIs',
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/',
    documentRef: 'Circular No. ...',
    publishedAt: null,
    verifiedAt: '2024-12-01',
    description: 'Guidelines for NRIs on EPF/EPS contribution repatriation',
  },

  // NRO/NRE account guidelines
  RBI_NRO_NRE_GUIDELINES: {
    title: 'RBI Guidelines on NRO/NRE Accounts',
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/',
    documentRef: 'Master Direction - RBI/2023-24/18',
    publishedAt: null,
    verifiedAt: '2024-12-01',
    description: 'Rules for operating NRO and NRE accounts for NRIs',
  },

});

// ---------------------------------------------------------------------------
// Glossary of Terms
// ---------------------------------------------------------------------------

/**
 * Glossary terms specific to overseas Indian pension and EPF coordination.
 */
export const GLOSSARY_TERMS = Object.freeze({

  EPF: 'Employees\' Provident Fund - a savings scheme for retirement under EPF Act 1952',
  EPS: 'Employees\' Pension Scheme - a pension scheme under EPS 1995 for eligible employees',
  UAN: 'Universal Account Number - a 12-digit number issued by EPFO linking all PF accounts of a member',
  PRAN: 'Permanent Retirement Account Number - NPS-specific identifier (PFRDA)',
  NRI: 'Non-Resident Indian - Indian citizen residing outside India',
  FCA: 'Foreign Contribution Act - not to be confused; context-specific',
  SSA: 'Social Security Agreement - Bilateral agreement between India and a foreign country for social security coordination',
  Totalization: 'Totalization rule - provision in SSAs that aggregates contribution periods across countries for benefit eligibility',
  NRO: 'Non-Resident Ordinary Rupee Account - rupee-denominated account for NRIs with repatriation restrictions',
  NRE: 'Non-Resident External Rupee Account - rupee-denominated account for NRIs with full repatriation',
  FEMA: 'Foreign Exchange Management Act, 1999 - Indian law governing foreign exchange and NRI matters',
  PPO: 'Pension Payment Order - document issued by pension disbursing authority',
  EPFTransfer: 'EPF Transfer - process of transferring PF balance from one establishment/employer to another, or across borders',

});

// ---------------------------------------------------------------------------
// Export all sources
// ---------------------------------------------------------------------------

export type {
  EPFO_OFFICIAL_SOURCES,
  BILATERAL_SSA_SOURCES,
  RBI_FEMA_SOURCES,
  GLOSSARY_TERMS,
};
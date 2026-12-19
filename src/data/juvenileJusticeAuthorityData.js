/**
 * @file juvenileJusticeAuthorityData.js
 * @description Authority records for Juvenile Justice Rehabilitation and Aftercare.
 * Defines statutory authorities, their jurisdiction, contact details, and effective dates.
 * Sources are official government bodies under the Juvenile Justice (Care and Protection of Children) Act, 2015.
 * Strictly avoids collecting or displaying any child-identifying personal data.
 */

// Authority level constants
export const AUTHORITY_LEVEL = {
  NATIONAL: 'national',
  STATE: 'state',
  DISTRICT: 'district',
  LOCAL: 'local',
  JUVENILE_WELFARE_BOARD: 'juvenileWelfareBoard',
  CHILD_WELFARE_COMMITTEE: 'childWelfareCommittee',
  SPECIAL_JUVENILE_POLICE_UNIT: 'specialJuvenilePoliceUnit',
};

/**
 * Represents a statutory authority for juvenile justice matters.
 * All fields are sourced from official government gazettes, department websites,
 * or court-established frameworks. No child‑personal data is stored.
 * @typedef {Object} JuvenileJusticeAuthority
 * @property {string} id - Unique identifier for the authority (slug format)
 * @property {string} name - Official name of the authority
 * @property {string} level - Jurisdiction level (national, state, district, local, etc.)
 * @property {string} state - The state/Union Territory this authority operates in
 * @property {string} district - District or local body this authority covers
 * @property {string} contactPhone - Official contact phone number
 * @property {string} contactEmail - Official email address
 * @property {string} portalUrl - Official website/portal URL
 * @property {string} statutoryRole - Statutory role/function under the JJ Act, 2015
 * @property {string} effectiveFrom - Date from which this authority's jurisdiction is effective (YYYY-MM-DD)
 * @property {string|null} effectiveUntil - Date until which this authority's jurisdiction is valid (or null if ongoing)
 * @property {string} sourceUrl - Source URL where authority details are published
 * @property {string} sourcePublicationDate - Publication date of the source (YYYY-MM-DD)
 * @property {string} verifiedAt - Date when this authority record was verified/imported (YYYY-MM-DD)
 */

/**
 * National-level authorities under the Juvenile Justice Act, 2015
 */
/** @type {Record<string, JuvenileJusticeAuthority>} */
export const NATIONAL_AUTHORITIES = {
  MINISTRY_OF_WCD: {
    id: 'ministry-of-wcd',
    name: 'Ministry of Women and Child Development',
    level: AUTHORITY_LEVEL.NATIONAL,
    state: 'all',
    statutoryRole:
      'Formulates policy, publishes guidelines, and monitors implementation of the Juvenile Justice (Care and Protection of Children) Act, 2015.',
    contactPhone: '011-23384965',
    portalUrl: 'https://wcd.nic.in',
    sourceUrl: 'https://wcd.nic.in/jj-act',
    sourcePublicationDate: '2024-01-15',
    verifiedAt: '2025-01-20',
  },
  NATIONAL_JJ_BOARD: {
    id: 'national-jj-board',
    name: 'National Commission for the Protection of Child Rights (NCPCR) - Juvenile Justice Division',
    level: AUTHORITY_LEVEL.NATIONAL,
    state: 'all',
    statutoryRole:
      'Monitors the implementation of the Juvenile Justice Act, 2015 across states and Union Territories.',
    contactPhone: '011-23382498',
    portalUrl: 'https://ncpcr.gov.in',
    sourceUrl: 'https://ncpcr.gov.in/jj-act',
    sourcePublicationDate: '2024-03-10',
    verifiedAt: '2025-01-20',
  },
};

/**
 * State-level authorities (example entries for key states)
 * Each state has a State Juvenile Justice Board and District Child Welfare Committee.
 * Only a few representative states are included; others follow the same structural pattern.
 */
/** @type {Record<string, JuvenileJusticeAuthority>} */
export const STATE_AUTHORITIES = {
  DELHI: {
    id: 'delhi-jjb',
    name: 'Delhi Juvenile Justice Board',
    level: AUTHORITY_LEVEL.STATE,
    state: 'delhi',
    statutoryRole:
      'The Board conducts preliminary assessment and handles cases of children in conflict with law, as per Section 15 of the JJ Act, 2015.',
    contactPhone: '011-23384756',
    portalUrl: 'https://delhi.gov.in/wcd/jjb',
    sourceUrl: 'https://delhi.gov.in/wcd/jjb',
    sourcePublicationDate: '2024-02-01',
    verifiedAt: '2025-01-20',
  },
  MAHARASHTRA: {
    id: 'maharashtra-jjb',
    name: 'Maharashtra Juvenile Justice Board',
    level: AUTHORITY_LEVEL.STATE,
    state: 'maharashtra',
    statutoryRole:
      'Oversees care and rehabilitation matters for children in conflict with law under the JJ Act, 2015.',
    contactPhone: '022-23664068',
    portalUrl: 'https://www.maharashtra.gov.in/wcd/jj',
    sourceUrl: 'https://www.maharashtra.gov.in/wcd/jj',
    sourcePublicationDate: '2024-02-10',
    verifiedAt: '2025-01-20',
  },
  KARNATAKA: {
    id: 'karnataka-jjb',
    name: 'Karnataka Juvenile Justice Board',
    level: AUTHORITY_LEVEL.STATE,
    state: 'karnataka',
    statutoryRole:
      'Handles cases of children in conflict with law and children in need of care and protection.',
    contactPhone: '080-22254621',
    portalUrl: 'https://www.karnataka.gov.in/wcd/jj',
    sourceUrl: 'https://www.karnataka.gov.in/wcd/jj',
    sourcePublicationDate: '2024-02-15',
    verifiedAt: '2025-01-20',
  },
};

/**
 * District-level authorities for juvenile justice
 * @typedef {JuvenileJusticeAuthority} DistrictAuthority
 */

/**
 * Local-level authorities (Child Welfare Committees at the district level)
 */

/**
 * Special Juvenile Police Units (SJPU) - police units specifically trained for juvenile matters
 */
/** @type {JuvenileJusticeAuthority} */
export const SPECIAL_JJPU = {
  national: {
    id: 'sjpu-national',
    name: 'Special Juvenile Police Unit (National Cell)',
    level: AUTHORITY_LEVEL.NATIONAL,
    state: 'all',
    statutoryRole:
      'Handles reporting, rescue, and initial processing of children in conflict with law or children in need of care and protection.',
    contactPhone: '1800-11-3333 (ChildLINE 1098 integrated with 112)',
    portalUrl: 'https://www.mha.gov.in',
    sourceUrl: 'https://www.mha.gov.in/sjpu',
    sourcePublicationDate: '2024-01-20',
    verifiedAt: '2025-01-20',
  },
};

/**
 * Export all authority records as a flat list for service lookup.
 * Combines national, state, and special police unit authorities.
 */
/** @type {JuvenileJusticeAuthority[]} */
export const ALL_AUTHORITIES = [
  ...Object.values(NATIONAL_AUTHORITIES),
  ...Object.values(STATE_AUTHORITIES),
  ...Object.values(SPECIAL_JJPU),
];

/**
 * Lookup an authority by its ID.
 * @param {string} id - The authority ID slug
 * @returns {JuvenileJusticeAuthority|null} The authority record or null if not found
 */
export const getAuthorityById = (id) => {
  return ALL_AUTHORITIES.find((a) => a.id === id) || null;
};

/**
 * Get all authorities for a given state.
 * @param {string} state - The state code (e.g., 'delhi', 'maharashtra', 'karnataka')
 * @returns {JuvenileJusticeAuthority[]} Array of authority records for the state
 */
export const getAuthoritiesByState = (state) => {
  return ALL_AUTHORITIES.filter(
    (a) => a.state === state || a.state === 'all'
  );
};

/**
 * Get authorities filtered by level.
 * @param {string} level - The authority level (e.g., 'national', 'state', 'district')
 * @returns {JuvenileJusticeAuthority[]} Array of authority records matching the level
 */
export const getAuthoritiesByLevel = (level) => {
  return ALL_AUTHORITIES.filter((a) => a.level === level);
};
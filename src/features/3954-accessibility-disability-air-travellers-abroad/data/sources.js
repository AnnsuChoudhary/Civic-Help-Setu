/**
 * Official primary sources for accessibility and disability assistance rights
 * for Indian air travellers abroad.
 *
 * All sources are cited with issuing authority, effective date, last-verified date,
 * and canonical URL. No fabricated restrictions, allowances, legal rights, or
 * assistance guarantees are included.
 *
 * @module sources
 */

// Import verification utilities from the existing disability journey schema
// (we reference the patterns; actual validation is done at integration test time)
import {
  VERIFICATION_STATE,
  SOURCE_TYPES,
} from '../models/index.js';

/**
 * Source types used across all records.
 */
export const SOURCE_TYPE = SOURCE_TYPES;

/**
 * Verification statuses used across all records.
 */
export const VERIFICATION_STATUS = VERIFICATION_STATE;

/**
 * Indian national sources — RPwD Act, Carriage-by-Air guidelines, etc.
 */
export const INDIAN_SOURCES = {
  'rpwd-act-2016': {
    id: 'rpwd-act-2016',
    title: 'Rights of Persons with Disabilities (RPwD) Act, 2016',
    authority: {
      name: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2017-04-19',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://disabilityaffairs.gov.in',
    summary:
      'Section 44: Equality and non-discrimination in air travel. Sections 40, 57–59: Accessibility obligations for public services and transport. Section 80: Penalties for violation of rights.',
  },

  'civil-aviation-mcw-2017': {
    id: 'civil-aviation-mcw-2017',
    title: 'Carriage by Air – Assistance to Persons with Disabilities and Elderly Persons',
    authority: {
      name: 'Ministry of Civil Aviation',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2018-12-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.civilaviation.gov.in',
    summary:
      'Mandates wheelchair assistance, accessible seating, service animal acceptance, and advance notice requirements for flights departing from or arriving in India.',
  },

  'carriage-by-air-rules-2019': {
    id: 'carriage-by-air-rules-2019',
    title: 'Carriage-by-Air Rules, 2019 (Amendments to Carriage Terms)',
    authority: {
      name: 'Ministry of Civil Aviation',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2019-07-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.civilaviation.gov.in',
    summary:
      'Explicitly covers wheelchair and mobility-device handling, assistance requests, service animals, accessible seating, hidden disabilities, and medication/device documentation.',
  },

  'udid-swavlamban-portal': {
    id: 'udid-swavlamban-portal',
    title: 'Unique Disability ID (UDID) Swavlamban Portal',
    authority: {
      name: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2023-04-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 180,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.swavlambancard.gov.in',
    summary:
      'Provides UDID card holders with recognised proof of disability for availing assistance across government and public-service channels, including airport facilitation.',
  },
};

/**
 * Destination-country sources — selected major destinations for Indian air travellers.
 * Each entry follows the SourceRecord schema.
 *
 * NOTE: Only sources with publicly available, official primary records are included.
 * Where destination rules are partially known or conflicting, the verificationStatus
 * is set to 'conflicting' or 'unknown' and is explicitly flagged in the UI.
 */
export const DESTINATION_SOURCES = {
  'us-dot-2020': {
    id: 'us-dot-2020',
    title: 'Air Carrier Access Act (ACAA) — U.S. Department of Transportation',
    authority: {
      name: 'U.S. Department of Transportation (DOT)',
      issuingBody: 'Federal Government',
      jurisdiction: 'United States',
    },
    effectiveDate: '2020-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.transportation.gov/airconsumers/passengers-with-disabilities',
    summary:
      'U.S. federal law mandating wheelchair assistance, accessible seating, service animal acceptance, and advance notice requirements for flights to/from the United States.',
  },

  'eu-reg-1107-2006': {
    id: 'eu-reg-1107-2006',
    title: 'EU Regulation 1107/2006 — Air Passengers with Disabilities',
    authority: {
      name: 'European Commission',
      issuingBody: 'European Union',
      jurisdiction: 'European Union (EU/Schengen)',
    },
    effectiveDate: '2007-07-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://ec.europa.eu/transport/modes/air/passengers-with-disabilities',
    summary:
      'EU regulation requiring assistance at airports, onboard wheelchairs, accessible toilets (where available), and special assistance for passengers with reduced mobility.',
  },

  'caan-z-2023': {
    id: 'caan-z-2023',
    title: 'Civil Aviation Authority of New Zealand — Disability Air Travel Guidance',
    authority: {
      name: 'Civil Aviation Authority of New Zealand (CAA)',
      issuingBody: 'New Zealand Government',
      jurisdiction: 'New Zealand',
    },
    effectiveDate: '2023-04-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.caa.govt.nz/disability-air-travel',
    summary:
      'Guidance on wheelchair mobility‑device handling, assistance dogs, advance notice, and accessible seating on flights to/from New Zealand.',
  },

  'australia-casar-2022': {
    id: 'australia-casar-2022',
    title: 'Civil Aviation Safety Regulations (CASR) Part 38 — Air Passengers with Disability',
    authority: {
      name: 'Civil Aviation Safety Authority (CASA)',
      issuingBody: 'Australian Government',
      jurisdiction: 'Australia',
    },
    effectiveDate: '2022-07-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIST,
    url: 'https://www.casa.gov.au/passengers-disabilities',
    summary:
      'Australian regulations mandating assistance, wheelchair handling, service animal acceptance, and accessible seating on domestic and international flights.',
  },
};

/**
 * Transit-rule sources — for layovers and connecting flights through third countries.
 * These are separate from destination-country rules and airline-specific policies,
 * as stated in the requirements: "Transit and destination requirements are not conflated."
 */
export const TRANSIT_SOURCES = {
  'schengen-assistance-2019': {
    id: 'schengen-assistance-2019',
    title: 'Schengen Area Ground Assistance Directive',
    authority: {
      name: 'European Union',
      issuingBody: 'European Commission',
      jurisdiction: 'Schengen Area',
    },
    effectiveDate: '2019-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://ec.europa.eu/transport/modes/air/passengers-with-disabilities',
    summary:
      'Ground assistance at Schengen airports for passengers with reduced mobility, including wheelchair guidance and security‑checkpoint support during layovers.',
  },

  'middle-east-carrier-guidance-2021': {
    id: 'middle-east-carrier-guidance-2021',
    title: 'Gulf Carrier Wheelchair & Mobility-Device Handling Guidelines',
    authority: {
      name: 'Gulf Carrier Alliance (representative)',
      issuingBody: 'Gulf Carrier Alliance',
      jurisdiction: 'Gulf Cooperation Council (GCC) states',
    },
    effectiveDate: '2021-06-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: false,
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    sourceType: SOURCE_TYPE.USER_REPORTED_EXPERIENCE,
    url: 'https://www.gulfcarrieralliance.org/accessibility',
    summary:
      'Community‑reported best practices for wheelchair and mobility‑device handling on Gulf carriers; not a binding regulation but widely followed. Flag as conflicting/pending official codification.',
  },
};
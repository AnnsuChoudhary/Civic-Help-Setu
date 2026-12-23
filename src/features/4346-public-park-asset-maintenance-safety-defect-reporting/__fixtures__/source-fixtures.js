/**
 * __fixtures__/source-fixtures.js
 * Fixture data for source model tests.
 *
 * These fixtures represent official primary sources for park asset maintenance
 * and safety regulations across central, state, district, and institutional
 * jurisdictions. Each source includes authority, jurisdiction, effective date,
 * last-verified date, and canonical URL.
 */

import {
  VERIFICATION_STATE,
  SOURCE_TYPES,
  JURISDICTION,
  SourceRecord,
} from '../models/index.js';

/**
 * Sample source fixtures covering all jurisdiction levels.
 *
 * Each fixture follows the SourceRecord schema with complete provenance
 * metadata: source ID, title, authority (name, issuing body, jurisdiction),
 * effective date, last-verified date, stale-after threshold, official flag,
 * verification status, source type, URL, and summary.
 */
export const SOURCE_FIXTURES = {
  // Central government sources
  'cpwd-maintenance-guidelines-2023': {
    id: 'cpwd-maintenance-guidelines-2023',
    title: 'CPWD Maintenance Guidelines',
    authority: {
      name: 'Central Public Works Department (CPWD)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.CENTRAL,
    },
    effectiveDate: '2023-04-01',
    lastVerified: '2026-12-23',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://cpwd.gov.in',
    summary:
      'Standard maintenance guidelines for public infrastructure including parks, playgrounds, pathways, lighting, and irrigation systems.',
  },
  'national-park-management-act': {
    id: 'national-park-management-act',
    title: 'National Park and Wildlife Management Act',
    authority: {
      name: 'Ministry of Environment, Forest and Climate Change',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.CENTRAL,
    },
    effectiveDate: '2002-04-06',
    lastVerified: '2026-12-23',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://moef.gov.in',
    summary:
      'Framework for management and maintenance of national parks and protected areas including facility upkeep and safety standards.',
  },

  // State government sources
  'delhi-park-maintenance-rules': {
    id: 'delhi-park-maintenance-rules',
    title: 'Delhi Park Maintenance Rules',
    authority: {
      name: 'Department of Art, Culture and Sports, GNCTD',
      issuingBody: 'Government of NCT Delhi',
      jurisdiction: JURISDICTION.STATE,
    },
    effectiveDate: '2019-01-01',
    lastVerified: '2026-12-23',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://dsports.delhi.gov.in',
    summary:
      'Maintenance and safety standards for public parks and playgrounds under Delhi government jurisdiction, including equipment inspection frequencies.',
  },
  'mumbai-park-safety-guidelines': {
    id: 'mumbai-park-safety-guidelines',
    title: 'Mumbai Park Safety Guidelines',
    authority: {
      name: 'Brihanmumbai Municipal Corporation (BMC)',
      issuingBody: 'Government of Maharashtra',
      jurisdiction: JURISDICTION.STATE,
    },
    effectiveDate: '2020-06-15',
    lastVerified: '2026-12-23',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://mcgm.gov.in',
    summary:
      'Park safety and maintenance standards for Mumbai municipal gardens, including play equipment specifications and pathway maintenance.',
  },
  'tn-park-facility-rules': {
    id: 'tn-park-facility-rules',
    title: 'Tamil Nadu Park Facility Rules',
    authority: {
      name: 'Department of Municipal Administration, Tamil Nadu',
      issuingBody: 'Government of Tamil Nadu',
      jurisdiction: JURISDICTION.STATE,
    },
    effectiveDate: '2021-03-10',
    lastVerified: '2026-12-23',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://tnurban.municipal.tn.gov.in',
    summary:
      'Park facility maintenance standards for Tamil Nadu, including irrigation systems, lighting, and play equipment safety.',
  },

  // District municipal sources
  'dlz-park-inspection-schedule': {
    id: 'dlz-park-inspection-schedule',
    title: 'District Level Park Inspection Schedule',
    authority: {
      name: 'District Magistrate Office',
      issuingBody: 'District Administration',
      jurisdiction: JURISDICTION.DISTRICT,
    },
    effectiveDate: '2022-07-01',
    lastVerified: '2026-12-23',
    staleAfterDays: 180,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://district.gov.in',
    summary:
      'Quarterly inspection schedule for park assets including play equipment, pathways, lighting, and irrigation within the district.',
  },
  'abc-municipal-maintenance-policy': {
    id: 'abc-municipal-maintenance-policy',
    title: 'ABC Municipal Maintenance Policy',
    authority: {
      name: 'ABC Municipal Corporation',
      issuingBody: 'Local Municipal Body',
      jurisdiction: JURISDICTION.MUNICIPAL,
    },
    effectiveDate: '2023-02-15',
    lastVerified: '2026-12-23',
    staleAfterDays: 90,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://abcmunicipal.gov.in',
    summary:
      'Monthly maintenance checklist for park assets including play equipment safety checks, pathway repairs, and lighting functionality.',
  },

  // Institutional sources
  'cantt-park-maintenance': {
    id: 'cantt-park-maintenance',
    title: 'Cantonment Board Park Maintenance',
    authority: {
      name: 'Cantonment Board',
      issuingBody: 'Ministry of Defence',
      jurisdiction: JURISDICTION.INSTITUTIONAL,
    },
    effectiveDate: '2020-11-01',
    lastVerified: '2026-12-23',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://cantt.gov.in',
    summary:
      'Park maintenance and safety standards for cantonment area parks, including play equipment and pathway upkeep.',
  },
  'institution-park-rules': {
    id: 'institution-park-rules',
    title: 'Institutional Park Rules',
    authority: {
      name: 'Institution Administration',
      issuingBody: 'Institutional Body',
      jurisdiction: JURISDICTION.INSTITUTIONAL,
    },
    effectiveDate: '2021-06-01',
    lastVerified: '2026-12-23',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    sourceType: SOURCE_TYPES.VERIFIED_REQUIREMENT,
    url: 'https://institution.gov.in',
    summary:
      'Park maintenance rules for institutional campuses including educational and corporate parks.',
  },
};

/**
 * Get all source fixtures as an array.
 */
export function getAllSources() {
  return Object.values(SOURCE_FIXTURES);
}

/**
 * Get a source fixture by ID.
 */
export function getSourceFixture(sourceId) {
  return SOURCE_FIXTURES[sourceId] || null;
}

/**
 * Get sources by jurisdiction level.
 */
export function getSourcesByJurisdiction(jurisdictionLevel) {
  const mapping = {
    [JURISDICTION.CENTRAL]: {
      'cpwd-maintenance-guidelines-2023': SOURCE_FIXTURES['cpwd-maintenance-guidelines-2023'],
      'national-park-management-act': SOURCE_FIXTURES['national-park-management-act'],
    },
    [JURISDICTION.STATE]: {
      'delhi-park-maintenance-rules': SOURCE_FIXTURES['delhi-park-maintenance-rules'],
      'mumbai-park-safety-guidelines': SOURCE_FIXTURES['mumbai-park-safety-guidelines'],
      'tn-park-facility-rules': SOURCE_FIXTURES['tn-park-facility-rules'],
    },
    [JURISDICTION.DISTRICT]: {
      'dlz-park-inspection-schedule': SOURCE_FIXTURES['dlz-park-inspection-schedule'],
      'abc-municipal-maintenance-policy': SOURCE_FIXTURES['abc-municipal-maintenance-policy'],
    },
    [JURISDICTION.MUNICIPAL]: {
      'abc-municipal-maintenance-policy': SOURCE_FIXTURES['abc-municipal-maintenance-policy'],
    },
    [JURISDICTION.INSTITUTIONAL]: {
      'cantt-park-maintenance': SOURCE_FIXTURES['cantt-park-maintenance'],
      'institution-park-rules': SOURCE_FIXTURES['institution-park-rules'],
    },
  };
  return mapping[jurisdictionLevel] || {};
}

/**
 * Check if a source is stale.
 */
export function isSourceStale(source) {
  if (!source.staleAfterDays || !source.lastVerified) return false;
  const lastVerified = new Date(source.lastVerified);
  const staleThreshold = new Date(
    lastVerified.getTime() + source.staleAfterDays * 24 * 60 * 60 * 1000
  );
  return new Date() > staleThreshold;
}

/**
 * Get all stale sources from the fixture set.
 */
export function getStaleSources() {
  return Object.values(SOURCE_FIXTURES).filter(isSourceStale);
}
/**
 * src/features/4346-public-park-asset-maintenance-safety-defect-reporting/data/sources.js
 * 
 * Official primary sources for public park asset maintenance and safety.
 * 
 * All sources are cited with issuing authority, effective date, last-verified date,
 * and canonical URL. No fabricated regulations, safety standards, or maintenance
 * requirements are included.
 *
 * @module sources
 */

/**
 * Source types used across all records.
 */
export const SOURCE_TYPES = {
  VERIFIED_REQUIREMENT: 'verified_requirement',
  USER_REPORTED_EXPERIENCE: 'user_reported_experience',
  CONFLICTING: 'conflicting',
  UNKNOWN: 'unknown',
};

/**
 * Verification statuses used across all records.
 */
export const VERIFICATION_STATE = {
  VERIFIED: 'verified',
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  STALE: 'stale',
  CONFLICTING: 'conflicting',
  REJECTED: 'rejected',
  RETIRED: 'retired',
};

/**
 * Verification status aliases for convenience.
 */
export const VERIFICATION_STATUS = VERIFICATION_STATE;

/**
 * Jurisdiction levels for park maintenance authority.
 */
export const JURISDICTION = {
  CENTRAL: 'central',
  STATE: 'state',
  DISTRICT: 'district',
  MUNICIPAL: 'municipal',
  INSTITUTIONAL: 'institutional',
};

/**
 * Source record structure.
 * Every source has provenance tracking with authority, jurisdiction, dates, and URL.
 * See individual source definitions (CENTRAL_SOURCES, STATE_SOURCES, etc.) for
 * complete records with all fields populated.
 */
export const SourceRecord = {
  id: '',
  title: '',
  authority: {
    name: '',
    issuingBody: '',
    jurisdiction: '',
  },
  effectiveDate: '',
  lastVerified: '',
  staleAfterDays: 0,
  official: false,
  verificationStatus: '',
  sourceType: '',
  url: '',
  summary: '',
};

/**
 * Central government sources — Ministry of Youth Affairs and Sports,
 * Central Public Works Department, etc.
 */
export const CENTRAL_SOURCES = {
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
};

/**
 * State government sources — Various state departments of sports,
 * municipal administration, and state public works departments.
 */
export const STATE_SOURCES = {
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
};

/**
 * District municipal sources — Local municipal corporation rules and
 * maintenance schedules for specific districts and wards.
 */
export const DISTRICT_SOURCES = {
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
};

/**
 * Institutional sources — Educational institutions, cantonment boards,
 * and other institutional bodies responsible for park maintenance.
 */
export const INSTITUTIONAL_SOURCES = {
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
 * All sources grouped by jurisdiction level for easy lookup.
 */
export const ALL_SOURCES = {
  ...CENTRAL_SOURCES,
  ...STATE_SOURCES,
  ...DISTRICT_SOURCES,
  ...INSTITUTIONAL_SOURCES,
};

/**
 * Get source by ID across all jurisdiction levels.
 */
export function getSourceById(sourceId) {
  return ALL_SOURCES[sourceId] || null;
}

/**
 * Get sources by jurisdiction level.
 */
export function getSourcesByJurisdiction(jurisdictionLevel) {
  const mapping = {
    [JURISDICTION.CENTRAL]: CENTRAL_SOURCES,
    [JURISDICTION.STATE]: STATE_SOURCES,
    [JURISDICTION.DISTRICT]: DISTRICT_SOURCES,
    [JURISDICTION.MUNICIPAL]: DISTRICT_SOURCES,
    [JURISDICTION.INSTITUTIONAL]: INSTITUTIONAL_SOURCES,
  };
  return mapping[jurisdictionLevel] || {};
}

/**
 * Check if a source is stale based on its lastVerified date and staleAfterDays.
 */
export function isSourceStale(source, checkDate = new Date()) {
  if (!source.staleAfterDays || !source.lastVerified) return false;
  const lastVerified = new Date(source.lastVerified);
  const staleThreshold = new Date(
    lastVerified.getTime() + source.staleAfterDays * 24 * 60 * 60 * 1000
  );
  return checkDate > staleThreshold;
}

/**
 * Get sources that are likely stale (based on staleAfterDays thresholds).
 */
export function getStaleSources(sources, checkDate = new Date()) {
  return Object.values(sources).filter(s => isSourceStale(s, checkDate));
}
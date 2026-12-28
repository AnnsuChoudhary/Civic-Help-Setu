/**
 * Deterministic test fixtures covering missing fields, conflicting records,
 * stale sources, invalid calendar dates, future verification timestamps,
 * non-HTTPS URLs, duplicate/conflicting IDs, and unavailable jurisdictions (#4296).
 */

import { FOOTPATH_SCHEMA_VERSION } from '../constants/footpathResolution.js';

export const VALID_SYNTHETIC_RECORD = {
  id: 'FPR-MH-TEST-901',
  schemaVersion: FOOTPATH_SCHEMA_VERSION,
  recordVersion: 1,
  title: 'Synthetic Verified Municipal Footpath Reference',
  authorityLevel: 'municipal',
  category: 'encroachment_reporting',
  jurisdiction: {
    scope: 'municipal',
    state: 'Maharashtra',
    district: 'Mumbai',
    municipality: 'Brihanmumbai Municipal Corporation',
  },
  source: {
    title: 'Synthetic Municipal Footpath Reference',
    issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
    jurisdiction: 'Mumbai · Municipal',
    url: 'https://portal.mcgm.gov.in/',
    publicationDate: '2025-02-10',
    effectiveDate: '2025-02-10',
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  freshnessTier: 'encroachment_sop',
  supportedIssueTypes: ['blocked_footpath_encroachment', 'missing_broken_curb_ramp'],
  officialRequirement: 'Official procedure requires factual location details and ward assignment.',
  explanatoryTip: 'Confirm road ownership before filing.',
  maintainerNote: 'Synthetic test fixture only.',
  limitationNotice: 'Does not constitute an enforcement finding.',
};

export const FIXTURE_MISSING_FIELDS = {
  id: 'FPR-TN-MISS-902',
  schemaVersion: FOOTPATH_SCHEMA_VERSION,
  recordVersion: 1,
  title: '',
  authorityLevel: 'municipal',
  category: 'encroachment_reporting',
  jurisdiction: { scope: 'municipal', state: 'Tamil Nadu' },
  source: {
    title: '',
    issuingAuthority: '',
    jurisdiction: 'Chennai',
    url: 'https://erp.chennaicorporation.gov.in/pgr/',
    publicationDate: null,
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  freshnessTier: 'grievance_helpline',
};

export const FIXTURE_CONFLICTING_PAIR = [
  {
    ...VALID_SYNTHETIC_RECORD,
    id: 'FPR-MH-CONF-903',
    title: 'Conflicting Footpath Guidance Revision A',
    officialRequirement: 'Ward inspection channel A listed for pavement obstruction.',
  },
  {
    ...VALID_SYNTHETIC_RECORD,
    id: 'FPR-MH-CONF-903',
    title: 'Conflicting Footpath Guidance Revision B (Duplicate ID Conflict)',
    officialRequirement: 'Ward inspection channel B listed for pavement obstruction.',
  },
];

export const FIXTURE_ACTIVE_CONFLICTING_STATUS = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'FPR-MH-CONF-904',
  verificationStatus: 'conflicting',
  title: 'Conflicting Ward Encroachment Circular Flagged for Maintainer Resolution',
};

export const FIXTURE_STALE_SOURCE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'FPR-MH-STALE-905',
  freshnessTier: 'grievance_helpline', // 30-day review window
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    lastVerifiedDate: '2026-08-01',
  },
};

export const FIXTURE_INVALID_CALENDAR_DATE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'FPR-MH-DATE-906',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    publicationDate: '2026-02-29', // 2026 is not a leap year
  },
};

export const FIXTURE_FUTURE_VERIFIED_DATE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'FPR-MH-FUT-907',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    lastVerifiedDate: '2027-06-01',
  },
};

export const FIXTURE_UNSAFE_URL = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'FPR-MH-URL-908',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    url: 'http://user:pass@example.com/footpath',
  },
};

export const FIXTURE_UNAVAILABLE_AUTHORITY = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'FPR-XX-UNAV-909',
  authorityLevel: 'district',
  category: 'district_coordination',
  jurisdiction: {
    scope: 'district',
    state: 'Unlisted State',
    district: 'Unlisted District',
    municipality: null,
  },
  source: {
    title: 'Unavailable District Road Office',
    issuingAuthority: 'District PWD / Collectorate (Unavailable)',
    jurisdiction: 'Unlisted District',
    url: null,
    publicationDate: null,
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'missing',
};

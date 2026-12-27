/**
 * Deterministic test fixtures covering missing fields, conflicting records,
 * stale sources, invalid calendar dates, future verification timestamps,
 * non-HTTPS URLs, duplicate/conflicting IDs, and unavailable jurisdictions (#4295).
 */

import { ROAD_EXCAVATION_SCHEMA_VERSION } from '../constants/roadExcavationTracker.js';

export const VALID_SYNTHETIC_RECORD = {
  id: 'REX-MH-TEST-901',
  schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
  recordVersion: 1,
  title: 'Synthetic Verified Municipal Trench Reference',
  authorityLevel: 'municipal',
  category: 'permit_procedure',
  jurisdiction: {
    scope: 'municipal',
    state: 'Maharashtra',
    district: 'Mumbai',
    municipality: 'Brihanmumbai Municipal Corporation',
  },
  source: {
    title: 'Synthetic Municipal SOP Reference',
    issuingAuthority: 'Brihanmumbai Municipal Corporation (BMC)',
    jurisdiction: 'Mumbai · Municipal',
    url: 'https://www.mcgm.gov.in/',
    publicationDate: '2025-01-15',
    effectiveDate: '2025-01-15',
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  freshnessTier: 'permit_procedure_sop',
  supportedIssueTypes: ['permit_clarification', 'restoration_delay'],
  officialRequirement: 'Official SOP requires permit scope confirmation before trench work.',
  explanatoryTip: 'Confirm ward noticeboard details before comparing dates.',
  maintainerNote: 'Synthetic test fixture only.',
  limitationNotice: 'Not a site permit.',
};

export const FIXTURE_MISSING_FIELDS = {
  id: 'REX-TN-MISS-902',
  schemaVersion: ROAD_EXCAVATION_SCHEMA_VERSION,
  recordVersion: 1,
  title: '',
  authorityLevel: 'municipal',
  category: 'permit_procedure',
  jurisdiction: { scope: 'municipal', state: 'Tamil Nadu' },
  source: {
    title: '',
    issuingAuthority: '',
    jurisdiction: 'Chennai',
    url: 'https://chennaicorporation.gov.in/',
    publicationDate: null,
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  freshnessTier: 'permit_procedure_sop',
};

export const FIXTURE_CONFLICTING_PAIR = [
  {
    ...VALID_SYNTHETIC_RECORD,
    id: 'REX-MH-CONF-903',
    title: 'Conflicting Trench Record Revision A',
    officialRequirement: 'Permitted restoration period stated as 14 days in Notice A.',
  },
  {
    ...VALID_SYNTHETIC_RECORD,
    id: 'REX-MH-CONF-903',
    title: 'Conflicting Trench Record Revision B (Duplicate ID Conflict)',
    officialRequirement: 'Permitted restoration period stated as 30 days in Notice B.',
  },
];

export const FIXTURE_ACTIVE_CONFLICTING_STATUS = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'REX-MH-CONF-904',
  verificationStatus: 'conflicting',
  title: 'Conflicting Circular Dates Flagged for Maintainer Resolution',
};

export const FIXTURE_STALE_SOURCE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'REX-MH-STALE-905',
  freshnessTier: 'grievance_helpline', // 30-day threshold
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    lastVerifiedDate: '2026-08-01',
  },
};

export const FIXTURE_INVALID_CALENDAR_DATE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'REX-MH-DATE-906',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    publicationDate: '2026-02-29', // 2026 is not a leap year
  },
};

export const FIXTURE_FUTURE_VERIFIED_DATE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'REX-MH-FUT-907',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    lastVerifiedDate: '2027-06-01',
  },
};

export const FIXTURE_UNSAFE_URL = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'REX-MH-URL-908',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    url: 'http://user:pass@example.com/trench',
  },
};

export const FIXTURE_UNAVAILABLE_AUTHORITY = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'REX-XX-UNAV-909',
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
    issuingAuthority: 'District Road Office (Unavailable)',
    jurisdiction: 'Unlisted District',
    url: null,
    publicationDate: null,
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'missing',
};

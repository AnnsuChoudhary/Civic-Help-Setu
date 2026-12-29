/**
 * Deterministic test fixtures covering missing fields, conflicting duplicate IDs,
 * active conflicting records, stale sources, invalid calendar dates, future
 * verification timestamps, unsafe non-HTTPS URLs, and unavailable authorities (#4302).
 */

import { MEDICINE_STOCKOUT_SCHEMA_VERSION } from '../constants/medicineStockoutDirectory.js';

export const VALID_SYNTHETIC_RECORD = {
  id: 'HMS-MH-TEST-901',
  schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
  recordVersion: 1,
  title: 'Synthetic Verified Hospital Essential Medicine Source',
  authorityLevel: 'state',
  category: 'state_edl_programme',
  jurisdiction: {
    scope: 'state',
    state: 'Maharashtra',
    district: null,
    municipality: null,
  },
  source: {
    title: 'Synthetic Maharashtra State EDL Reference',
    issuingAuthority: 'Public Health Department, Govt. of Maharashtra',
    jurisdiction: 'Maharashtra · State',
    url: 'https://arogya.maharashtra.gov.in',
    publicationDate: '2025-04-12',
    effectiveDate: '2025-04-12',
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  freshnessTier: 'procurement_supply_portal',
  supportedIssueTypes: ['formulary_counter_stockout', 'directed_outside_purchase_without_na'],
  officialRequirement: 'Official procedure requires facility tier, generic INN, and dated NA check.',
  explanatoryTip: 'Confirm displayed EDL board before lodging a stock-out grievance.',
  communityObservation: null,
  maintainerNote: 'Synthetic test fixture only.',
  limitationNotice: 'Does not guarantee live pharmacy counter stock.',
};

export const FIXTURE_MISSING_FIELDS = {
  id: 'HMS-TN-MISS-902',
  schemaVersion: MEDICINE_STOCKOUT_SCHEMA_VERSION,
  recordVersion: 1,
  title: '',
  authorityLevel: 'state',
  category: 'state_edl_programme',
  jurisdiction: { scope: 'state', state: 'Tamil Nadu' },
  source: {
    title: '',
    issuingAuthority: '',
    jurisdiction: 'Tamil Nadu',
    url: 'https://tnmsc.tn.gov.in',
    publicationDate: null,
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  freshnessTier: 'procurement_supply_portal',
};

export const FIXTURE_CONFLICTING_PAIR = [
  {
    ...VALID_SYNTHETIC_RECORD,
    id: 'HMS-MH-CONF-903',
    title: 'Conflicting Maharashtra EDL Notice A',
    officialRequirement: 'Portal channel A listed for Maharashtra hospital stock-outs.',
  },
  {
    ...VALID_SYNTHETIC_RECORD,
    id: 'HMS-MH-CONF-903',
    title: 'Conflicting Maharashtra EDL Notice B (Duplicate ID Conflict)',
    officialRequirement: 'Portal channel B listed for Maharashtra hospital stock-outs.',
  },
];

export const FIXTURE_ACTIVE_CONFLICTING_STATUS = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'HMS-MH-CONF-904',
  verificationStatus: 'conflicting',
  title: 'Conflicting Hospital Local-Purchase SOP Flagged for Review',
};

export const FIXTURE_STALE_SOURCE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'HMS-MH-STALE-905',
  freshnessTier: 'counter_stock_notice', // 14-day review threshold
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    lastVerifiedDate: '2026-08-01',
  },
};

export const FIXTURE_INVALID_CALENDAR_DATE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'HMS-MH-DATE-906',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    publicationDate: '2026-02-29', // 2026 is not a leap year
  },
};

export const FIXTURE_FUTURE_VERIFIED_DATE = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'HMS-MH-FUT-907',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    lastVerifiedDate: '2027-06-01',
  },
};

export const FIXTURE_UNSAFE_URL = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'HMS-MH-URL-908',
  source: {
    ...VALID_SYNTHETIC_RECORD.source,
    url: 'http://user:pass@example.com/stockout',
  },
};

export const FIXTURE_UNAVAILABLE_AUTHORITY = {
  ...VALID_SYNTHETIC_RECORD,
  id: 'HMS-XX-UNAV-909',
  authorityLevel: 'district',
  category: 'district_drug_warehouse',
  jurisdiction: {
    scope: 'district',
    state: 'Unlisted State',
    district: 'Unlisted District CMO',
    municipality: null,
  },
  source: {
    title: 'Unavailable District CMO & Drug Warehouse Directory',
    issuingAuthority: 'District Chief Medical Officer (Unavailable)',
    jurisdiction: 'Unlisted District',
    url: null,
    publicationDate: null,
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'missing',
};

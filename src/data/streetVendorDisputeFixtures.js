/**
 * Valid and invalid test fixtures for the Street Vendor Certificate, Vending
 * Zone and Survey Record Dispute Planner (#4334).
 * Uses strictly synthetic records and test metadata — zero real citizen data.
 */

import { VENDOR_DISPUTE_SCHEMA_VERSION } from '../constants/streetVendorDispute.js';

export const VALID_SYNTHETIC_SOURCE_RECORD = Object.freeze({
  id: 'SVD-TEST-ULB-901',
  schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
  recordVersion: 1,
  title: 'Synthetic Municipal TVC Survey Objection Notice',
  authorityLevel: 'municipal',
  category: 'survey_record_access',
  jurisdiction: {
    scope: 'municipal',
    state: 'Maharashtra',
    district: 'Synthetic District',
    municipality: 'Synthetic Municipal Council',
  },
  source: {
    title: 'Synthetic ULB TVC Draft Survey Notice',
    issuingAuthority: 'Synthetic Municipal TVC Cell',
    jurisdiction: 'Synthetic Ward 4',
    url: 'https://aaplesarkar.mahaonline.gov.in/',
    publicationDate: '2026-11-01',
    effectiveDate: '2026-11-05',
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  freshnessTier: 'tvc_notice_and_survey_roll',
  supportedIssueTypes: ['survey_omission_or_error'],
  officialRequirement:
    'Synthetic municipal notice sets a written objection desk for vendors omitted from the published draft survey roll.',
  explanatoryGuidance:
    'Bring your survey acknowledgement slip and obtain a stamped inward receipt.',
  maintainerNote: 'Synthetic test fixture only.',
  limitationNotice: 'Synthetic fixture; not a real municipal notice.',
  relatedRecordIds: ['SVD-IN-SVA-001'],
  nextRecordId: 'SVD-IN-SVA-001',
});

export const INVALID_RECORD_FIXTURES = Object.freeze({
  missingRequiredFields: {
    id: 'SVD-TEST-BAD-902',
    schemaVersion: VENDOR_DISPUTE_SCHEMA_VERSION,
    recordVersion: 1,
    title: '',
    authorityLevel: 'municipal',
    category: 'survey_record_access',
    verificationStatus: 'verified',
    freshnessTier: 'tvc_notice_and_survey_roll',
    officialRequirement: '',
    explanatoryGuidance: 'Guidance only',
    source: {
      title: 'Broken source',
      issuingAuthority: 'Unknown',
      jurisdiction: 'Test',
      url: 'https://mohua.gov.in/',
      publicationDate: null,
      effectiveDate: null,
      lastVerifiedDate: '2026-12-20',
    },
  },
  invalidUrlProtocol: {
    ...VALID_SYNTHETIC_SOURCE_RECORD,
    id: 'SVD-TEST-BAD-903',
    source: {
      ...VALID_SYNTHETIC_SOURCE_RECORD.source,
      url: ['java', 'script:alert(1)'].join(''),
    },
  },
  invalidCalendarDate: {
    ...VALID_SYNTHETIC_SOURCE_RECORD,
    id: 'SVD-TEST-BAD-904',
    source: {
      ...VALID_SYNTHETIC_SOURCE_RECORD.source,
      publicationDate: '2026-02-30',
      lastVerifiedDate: '2026-12-20',
    },
  },
  futureVerifiedDate: {
    ...VALID_SYNTHETIC_SOURCE_RECORD,
    id: 'SVD-TEST-BAD-905',
    source: {
      ...VALID_SYNTHETIC_SOURCE_RECORD.source,
      lastVerifiedDate: '2099-01-15',
    },
  },
  staleVerifiedDate: {
    ...VALID_SYNTHETIC_SOURCE_RECORD,
    id: 'SVD-TEST-STALE-906',
    source: {
      ...VALID_SYNTHETIC_SOURCE_RECORD.source,
      lastVerifiedDate: '2026-03-01',
    },
  },
  brokenCrossReference: {
    ...VALID_SYNTHETIC_SOURCE_RECORD,
    id: 'SVD-TEST-BAD-907',
    nextRecordId: 'SVD-DOES-NOT-EXIST-999',
  },
  effectiveBeforePublication: {
    ...VALID_SYNTHETIC_SOURCE_RECORD,
    id: 'SVD-TEST-BAD-908',
    source: {
      ...VALID_SYNTHETIC_SOURCE_RECORD.source,
      publicationDate: '2026-11-20',
      effectiveDate: '2026-11-01',
    },
  },
});

export const SAMPLE_CONFLICTING_PLAN_INPUT = Object.freeze({
  state: 'Delhi',
  localBodyType: 'special_land_authority',
  issueType: 'relocation_or_eviction_notice',
  vendorCategory: 'survey_slip_only',
  zoneClassification: 'special_land_agency',
  surveyRecordState: 'omitted_from_published_list',
  noticeStatus: 'written_notice_under_30_days_or_undated',
  svanidhiLorUsedAsCov: true,
  journeyState: 'drafting_tvc_objection',
  surveyDate: '2026-10-15',
  noticeDate: '2026-10-01', // Before survey date -> timeline conflict
  relocationDate: '2026-10-10',
  seizureDate: '',
  followupDate: '',
  wardOrMarketLabel: 'Synthetic North Gate Market (Test)',
  evidenceTags: ['survey_acknowledgement_or_slip', 'written_relocation_or_zone_notice'],
  userNotes: 'User-observed boundary note without personal IDs.',
});

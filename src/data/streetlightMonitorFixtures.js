/**
 * Synthetic test fixtures for Streetlight Failure Mapping and Repair Service-Level
 * Monitor (#4294): missing fields, conflicting duplicates, stale sources, invalid/future
 * dates, unavailable authorities, PII violations, invalid evidence files, and v1<->v2
 * schema migration / rollback scenarios.
 */

import { STREETLIGHT_MONITOR_SCHEMA_VERSION } from '../constants/streetlightMonitor.js';

export const VALID_SAMPLE_RECORD = Object.freeze({
  id: 'fixture-mh-pole',
  schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
  recordVersion: 1,
  title: 'Fixture Municipal Pole Source',
  authorityLevel: 'municipal',
  category: 'service_level_charter',
  jurisdiction: {
    scope: 'municipal',
    state: 'Maharashtra',
    district: 'Mumbai',
    municipality: 'Brihanmumbai Municipal Corporation',
  },
  source: {
    title: 'Fixture BMC FAQ',
    issuingAuthority: 'Brihanmumbai Municipal Corporation',
    jurisdiction: 'Mumbai, Maharashtra',
    url: 'https://www.mcgm.gov.in/',
    publicationDate: '2026-11-01',
    effectiveDate: '2026-11-05',
    lastVerifiedDate: '2026-12-20',
  },
  verificationStatus: 'verified',
  dataCompleteness: 'complete',
  freshnessTier: 'repair_sla_circular',
  reviewIntervalDays: 30,
  supportedIssueTypes: ['broken_streetlight'],
  officialRequirement: 'Fixture municipal pole repair guidance.',
  explanatoryTip: 'Confirm ward electrical office.',
  communityObservationNote: 'Observation requires separate check.',
  maintainerNote: 'Synthetic test fixture.',
});

export const FIXTURE_MISSING_FIELDS = Object.freeze({
  id: 'fixture-missing-fields',
  schemaVersion: STREETLIGHT_MONITOR_SCHEMA_VERSION,
  recordVersion: 1,
  title: '',
  authorityLevel: 'municipal',
  category: 'grievance_portal',
  jurisdiction: {
    scope: 'municipal',
    state: 'Maharashtra',
    district: 'Mumbai',
    municipality: '',
  },
  source: {
    title: '',
    issuingAuthority: '',
    jurisdiction: '',
    url: 'https://www.mcgm.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedDate: '',
  },
  verificationStatus: 'verified',
  freshnessTier: 'portal_helpline',
  reviewIntervalDays: 30,
  supportedIssueTypes: ['broken_streetlight'],
  officialRequirement: '',
});

export const FIXTURE_CONFLICTING_DUPLICATES = Object.freeze([
  VALID_SAMPLE_RECORD,
  {
    ...VALID_SAMPLE_RECORD,
    title: 'Conflicting Duplicate Municipal Pole Source',
  },
]);

export const FIXTURE_STALE_SOURCE = Object.freeze({
  ...VALID_SAMPLE_RECORD,
  id: 'fixture-stale-source',
  title: 'Stale Municipal SLA Circular',
  freshnessTier: 'repair_sla_circular',
  reviewIntervalDays: 30,
  slaMinutes: 1440,
  source: {
    ...VALID_SAMPLE_RECORD.source,
    publicationDate: '2025-01-10',
    effectiveDate: '2025-01-15',
    lastVerifiedDate: '2026-08-01',
  },
});

export const FIXTURE_INVALID_DATES = Object.freeze({
  leapDayBad: {
    ...VALID_SAMPLE_RECORD,
    id: 'fixture-bad-leap',
    source: {
      ...VALID_SAMPLE_RECORD.source,
      lastVerifiedDate: '2026-02-29',
    },
  },
  futureVerified: {
    ...VALID_SAMPLE_RECORD,
    id: 'fixture-future-verified',
    source: {
      ...VALID_SAMPLE_RECORD.source,
      lastVerifiedDate: '2028-04-01',
    },
  },
  publishedAfterVerified: {
    ...VALID_SAMPLE_RECORD,
    id: 'fixture-pub-after-verified',
    source: {
      ...VALID_SAMPLE_RECORD.source,
      publicationDate: '2026-12-26',
      lastVerifiedDate: '2026-12-20',
    },
  },
});

export const FIXTURE_INVALID_URLS = Object.freeze({
  nonHttps: {
    ...VALID_SAMPLE_RECORD,
    id: 'fixture-http-url',
    source: {
      ...VALID_SAMPLE_RECORD.source,
      url: 'http://www.mcgm.gov.in/',
    },
  },
  unapprovedHost: {
    ...VALID_SAMPLE_RECORD,
    id: 'fixture-unapproved-host',
    source: {
      ...VALID_SAMPLE_RECORD.source,
      url: 'https://unofficial-civic-mirror.example.com/streetlights',
    },
  },
  embeddedCredentials: {
    ...VALID_SAMPLE_RECORD,
    id: 'fixture-cred-url',
    source: {
      ...VALID_SAMPLE_RECORD.source,
      url: 'https://user:secret@www.mcgm.gov.in/',
    },
  },
});

export const FIXTURE_UNAVAILABLE_AUTHORITY_QUERY = Object.freeze({
  state: 'Assam',
  municipality: 'Unlisted Municipality',
  issueType: 'broken_streetlight',
  ownership: 'municipal_street',
});

export const FIXTURE_DRAFT_V1 = Object.freeze({
  version: 1,
  area: 'MH',
  ward: 'K-WEST',
  site: 'NE',
  note: 'Please check dark stretch near school crossing.',
  entries: [
    {
      date: '2026-12-20T20:15',
      kind: 'Outage observed',
      category: 'Dark stretch',
      impact: 'Crossing visibility',
      proof: 'Dated note',
    },
    {
      date: '2026-12-21T09:00',
      kind: 'Complaint lodged',
      category: 'Streetlight pole repair',
      impact: 'Crossing visibility',
      proof: 'Complaint receipt',
    },
  ],
});

export const FIXTURE_PII_TEXTS = Object.freeze({
  aadhaar: 'My Aadhaar is 5544 3322 1100 and pole is dark.',
  phone: 'Call me back on 9876543210 for repair status.',
  email: 'Send updates to resident.test@gmail.com.',
  password: 'Portal password is secret123 and OTP 445566.',
  pan: 'Applicant PAN ABCDE1234F attached.',
});

export const FIXTURE_INVALID_UPLOADS = Object.freeze({
  executableBytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]),
  svgPayload: new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  htmlPayload: new TextEncoder().encode('<!doctype html><html><script>alert(1)</script></html>'),
  spoofedPngBytes: new TextEncoder().encode('NOT_A_REAL_PNG_BINARY_HEADER'),
});

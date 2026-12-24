// Reusable synthetic test fixtures for Groundwater Extraction Permission & Borewell Compliance (#3839).
import { GROUNDWATER_RECORDS } from '../catalog.js';
import { BLANK_DRAFT } from '../draft.js';

export const FIXTURE_BASE_RECORD = GROUNDWATER_RECORDS[0]; // Karnataka / Bengaluru Urban notified
export const FIXTURE_AMBIGUOUS_DISTRICT_RECORDS = GROUNDWATER_RECORDS.filter(
  (r) => r.state === 'Karnataka' && r.district === 'Bengaluru Urban',
);
export const FIXTURE_CONFLICT_RECORD = GROUNDWATER_RECORDS.find((r) => r.hasConflict);

export const FIXTURE_STALE_RECORD = {
  ...FIXTURE_BASE_RECORD,
  id: 'fixture-stale-zone',
  lastVerified: '2025-01-15',
  sourceDate: '2024-06-01',
};

export const FIXTURE_EXPIRED_RECORD = {
  ...FIXTURE_BASE_RECORD,
  id: 'fixture-expired-notice',
  validFrom: '2024-01-01',
  validTo: '2025-12-31',
};

export const FIXTURE_UNKNOWN_DATES_RECORD = {
  ...FIXTURE_BASE_RECORD,
  id: 'fixture-unknown-dates',
  lastVerified: null,
  sourceDate: null,
  validFrom: null,
  validTo: null,
};

export const FIXTURE_INVALID_HOST_RECORD = {
  ...FIXTURE_BASE_RECORD,
  id: 'fixture-untrusted-host',
  portalUrl: 'https://unofficial-agent-portal.example.com/noc',
};

export const FIXTURE_CHANGED_SOURCE_RECORD = {
  ...FIXTURE_BASE_RECORD,
  revision: 2,
  sourceDate: '2026-12-24',
  lastVerified: '2026-12-24',
};

export const FIXTURE_SAFE_DRAFT = {
  ...BLANK_DRAFT,
  category: 'new_borewell_noc',
  stage: 'application_submitted',
  confidence: 'compared_by_me',
  caseTag: 'Unit-B Borewell Check',
  observationDate: '2026-12-20',
  lat: '12.971598',
  lon: '77.594566',
  notes: 'Confirmed block classification on Antharjala before filling site layout form.',
  done: [0, 1],
};

export const FIXTURE_SENSITIVE_DRAFT = {
  ...BLANK_DRAFT,
  notes: 'Applicant Aadhaar 1234 5678 9012 and OTP 445566 shared',
};

export const FIXTURE_VALID_REVIEW_PAYLOAD = {
  recordId: FIXTURE_BASE_RECORD.id,
  revision: FIXTURE_BASE_RECORD.revision,
  category: 'new_borewell_noc',
  reason: 'location',
  consent: true,
};

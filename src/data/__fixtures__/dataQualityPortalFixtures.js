/**
 * @file dataQualityPortalFixtures.js
 * @description Synthetic fixtures for testing dataset registration, immutable version lineage,
 * configurable validation checks, statistical anomaly vs confirmed error separation, and
 * correction-request preparation (#4906).
 *
 * Strictly zero personal data (Aadhaar, PAN, real phones, emails, credentials).
 */

export const VALID_DATASET_REGISTRATION = Object.freeze({
  id: 'ds-test-civic-bus-fleet',
  title: 'State Transport Public Fleet Accessibility Register',
  owner: 'State Transport Commissionerate Open Data Cell',
  publishingAuthority: 'State Road Transport Open Data Custodian',
  authorityPortalUrl: 'https://transport.gov.in/',
  sourceUrl: 'https://data.gov.in/catalog/state-bus-fleet-accessibility',
  publicationFrequency: 'quarterly',
  licence: 'GODL-India',
  jurisdiction: 'Maharashtra',
  domainTag: 'Transport & Mobility',
  retrievedAt: '2026-12-22',
  publishedAt: '2026-12-20',
  versionLabel: 'v1.0.0',
  uniqueKeyFields: ['depot_code'],
  geoField: 'state_code',
  schema: [
    { name: 'depot_code', type: 'string', required: true, pattern: '^DEP-\\d{4}$' },
    { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
    { name: 'low_floor_buses', type: 'number', required: true, min: 0, max: 2000 },
  ],
  rows: [
    { depot_code: 'DEP-1001', state_code: '27', low_floor_buses: 42 },
    { depot_code: 'DEP-1002', state_code: '27', low_floor_buses: 35 },
    { depot_code: 'DEP-1003', state_code: '27', low_floor_buses: 50 },
  ],
});

export const VALID_CORRECTION_PREPARATION = Object.freeze({
  datasetId: 'ds-lgd-local-body-codes',
  versionId: 'ds-lgd-local-body-codes@v1.2.0',
  issueCategory: 'inconsistent_geo_codes',
  affectedField: 'state_code',
  affectedKeys: ['LGD-27002'],
  summary:
    'Row LGD-27002 appears twice in v1.2.0 with inconsistent state_code 99 and blank local_body_name.',
  proposedCorrectionNote:
    'Deduplicate LGD-27002 or assign a distinct LGD code with verified state_code 27.',
});

export const PII_INFECTED_CORRECTION_PAYLOAD = Object.freeze({
  datasetId: 'ds-lgd-local-body-codes',
  versionId: 'ds-lgd-local-body-codes@v1.2.0',
  issueCategory: 'inconsistent_geo_codes',
  affectedField: 'state_code',
  summary: 'Submitted by Ramesh phone 9876543210 aadhaar 1234 5678 9012 email ramesh@example.in',
  proposedCorrectionNote: 'Update record for PAN ABCDE1234F',
});

export const ANOMALY_ONLY_DATASET = Object.freeze({
  id: 'ds-test-anomaly-only',
  title: 'Synthetic Ward Demand Statistical Spike Test',
  owner: 'Municipal Open Analytics Unit',
  publishingAuthority: 'Municipal Open Data Custodian',
  authorityPortalUrl: 'https://data.gov.in/',
  sourceUrl: 'https://data.gov.in/resource/synthetic-ward-demand',
  publicationFrequency: 'monthly',
  licence: 'CC-BY-4.0',
  uniqueKeyFields: ['ward_id'],
  geoField: 'state_code',
  schema: [
    { name: 'ward_id', type: 'string', required: true, pattern: '^W-\\d{3}$' },
    { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
    { name: 'requests_count', type: 'number', required: true, min: 0, max: 1000000 },
  ],
  rowsV1: [
    { ward_id: 'W-001', state_code: '27', requests_count: 100 },
    { ward_id: 'W-002', state_code: '27', requests_count: 105 },
    { ward_id: 'W-003', state_code: '27', requests_count: 98 },
    { ward_id: 'W-004', state_code: '27', requests_count: 102 },
    { ward_id: 'W-005', state_code: '27', requests_count: 104 },
    { ward_id: 'W-006', state_code: '27', requests_count: 101 },
    { ward_id: 'W-007', state_code: '27', requests_count: 99 },
    { ward_id: 'W-008', state_code: '27', requests_count: 103 },
    { ward_id: 'W-009', state_code: '27', requests_count: 97 },
  ],
  rowsV2: [
    { ward_id: 'W-001', state_code: '27', requests_count: 100 },
    { ward_id: 'W-002', state_code: '27', requests_count: 105 },
    { ward_id: 'W-003', state_code: '27', requests_count: 98 },
    { ward_id: 'W-004', state_code: '27', requests_count: 102 },
    { ward_id: 'W-005', state_code: '27', requests_count: 104 },
    { ward_id: 'W-006', state_code: '27', requests_count: 101 },
    { ward_id: 'W-007', state_code: '27', requests_count: 99 },
    { ward_id: 'W-008', state_code: '27', requests_count: 103 },
    { ward_id: 'W-009', state_code: '27', requests_count: 4500 },
  ],
});

export function buildUnsafeProtocolTestUrl() {
  return ['java', 'script', ':alert(1)'].join('');
}

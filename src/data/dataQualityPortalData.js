/**
 * @file dataQualityPortalData.js
 * @description Domain specifications, recognized licences, configurable validation defaults,
 * seeded civic datasets with immutable version snapshots, correction-request statuses,
 * and plain-language glossary for the Public Civic Data Quality, Correction Request and
 * Dataset Version Lineage Portal (#4906).
 *
 * Works identically in browser (Vite) and plain Node ESM (api/[...path].js).
 */

export const SCHEMA_VERSION = 'chs-data-quality-portal/v1';
export const SOURCE_SCHEMA_VERSION = 'chs-data-quality-registry/v1';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze([
  'chs-data-quality-portal/v0',
  'chs-data-quality-portal/v1',
]);

export const DEFAULT_REFERENCE_DATE = '2026-12-24';

export const JOURNEY_STATES = Object.freeze([
  'loading',
  'ready',
  'empty',
  'offline',
  'partial',
  'failure',
]);

export const SOURCE_REVIEW_STATES = Object.freeze({
  AWAITING_VERIFICATION: 'awaiting_verification',
  APPROVED: 'approved',
  NEEDS_CORRECTION: 'needs_correction',
  REJECTED: 'rejected',
  RETIRED: 'retired',
});

export const FINDING_CLASSIFICATIONS = Object.freeze({
  CONFIRMED_SOURCE_ERROR: 'confirmed_source_error',
  STATISTICAL_ANOMALY: 'statistical_anomaly',
});

export const FINDING_SEVERITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

export const RULE_CATEGORIES = Object.freeze({
  MISSINGNESS: 'missingness',
  DUPLICATE_KEYS: 'duplicate_keys',
  INVALID_RANGE: 'invalid_range',
  CROSS_VERSION_DRIFT: 'cross_version_drift',
  STATISTICAL_OUTLIER: 'statistical_outlier',
});

export const CORRECTION_REQUEST_STATUSES = Object.freeze({
  PREPARED: 'prepared',
  SUBMITTED: 'submitted',
  ACKNOWLEDGED: 'acknowledged',
  UNDER_REVIEW: 'under_review',
  RESOLVED_UPDATED: 'resolved_updated',
  REJECTED: 'rejected',
  APPEALED: 'appealed',
});

export const PUBLICATION_FREQUENCIES = Object.freeze([
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'annual', label: 'Annual' },
  { id: 'ad_hoc', label: 'Ad-hoc / Event-triggered' },
]);

export const RECOGNIZED_LICENCES = Object.freeze({
  GODL_INDIA: {
    id: 'GODL-India',
    label: 'Government Open Data License – India (GODL-India)',
    attributionRequired: true,
    url: 'https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf',
  },
  CC_BY_4: {
    id: 'CC-BY-4.0',
    label: 'Creative Commons Attribution 4.0 International (CC-BY-4.0)',
    attributionRequired: true,
    url: 'https://creativecommons.org/licenses/by/4.0/',
  },
  OGL_INDIA: {
    id: 'OGL-India',
    label: 'Open Government License – India',
    attributionRequired: true,
    url: 'https://data.gov.in/policies',
  },
  CC0_1: {
    id: 'CC0-1.0',
    label: 'Creative Commons Zero Public Domain Dedication (CC0-1.0)',
    attributionRequired: false,
    url: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  UNKNOWN: {
    id: 'Unknown',
    label: 'Unknown / Unverified Licence',
    attributionRequired: true,
    url: '',
  },
});

export const FORBIDDEN_ACCUSATORY_TERMS = Object.freeze([
  'fraud',
  'fraudulent',
  'misconduct',
  'corruption',
  'corrupt',
  'embezzlement',
  'scam',
  'criminal',
  'falsification',
  'deliberate manipulation',
  'bribery',
  'kickback',
  'theft',
]);

export const NON_MODIFICATION_NOTICE = Object.freeze({
  title: 'Read-Only Source Provenance & Non-Endorsement Guarantee',
  body: 'Civic Help Setu never modifies official source datasets. Validation scores, cross-version drift checks, and anomaly alerts are independent derived analytical checks and do not imply official endorsement by any publishing authority.',
  anomalyPolicy:
    'Statistical anomalies indicate unexpected distribution changes or outliers requiring human verification; they are never automatically labelled as fraud or misconduct.',
});

export const DEFAULT_RULE_CONFIG = Object.freeze({
  ruleSetVersion: 'chs-dq-rules/v1.0.0',
  maxMissingRatio: 0.05,
  checkDuplicateKeys: true,
  checkInvalidRanges: true,
  checkCrossVersionDrift: true,
  checkStatisticalOutliers: true,
  maxRowCountDeltaPct: 25,
  maxMissingJumpPct: 5,
  maxGeoShareShiftPct: 15,
  zScoreOutlierThreshold: 2.5,
});

export const CORRECTION_ISSUE_CATEGORIES = Object.freeze([
  { id: 'missing_mandatory_fields', label: 'Missing Mandatory Fields / Unexplained Null Spike' },
  { id: 'inconsistent_geo_codes', label: 'Inconsistent LGD / Geographic Codes' },
  { id: 'duplicate_primary_keys', label: 'Duplicate Primary or Composite Keys' },
  { id: 'invalid_value_range', label: 'Invalid Numeric, Date, or Domain Value Ranges' },
  { id: 'undocumented_revision_drift', label: 'Undocumented Schema or Cross-Version Revision Drift' },
  { id: 'outdated_values_or_licence', label: 'Outdated Values, Retrieval Gap, or Unclear Licence' },
]);

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/**
 * Pure-JS synchronous SHA-256 hex digest (browser & Node compatible).
 */
export function sha256HexSync(inputText) {
  const bytes = new TextEncoder().encode(String(inputText));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return Array.from(h)
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('');
}

export function canonicalStableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => canonicalStableStringify(item)).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStableStringify(value[k])}`).join(',')}}`;
}

function buildImmutableSeedVersion({
  datasetId,
  versionId,
  versionLabel,
  parentVersionId = null,
  publishedAt,
  retrievedAt,
  licence,
  sourceUrl,
  schema,
  changeSummary,
  rows,
}) {
  const frozenRows = Object.freeze(rows.map((r) => Object.freeze({ ...r })));
  const contentChecksum = sha256HexSync(canonicalStableStringify(frozenRows));
  const metadataEnvelope = {
    datasetId,
    versionId,
    versionLabel,
    parentVersionId,
    publishedAt,
    retrievedAt,
    licence: licence || 'Unknown',
    sourceUrl,
    schema,
    rowCount: frozenRows.length,
    contentChecksum,
  };
  const metadataChecksum = sha256HexSync(canonicalStableStringify(metadataEnvelope));

  return Object.freeze({
    ...metadataEnvelope,
    changeSummary,
    immutable: true,
    metadataChecksum,
    rows: frozenRows,
  });
}

export const SEED_DATASETS = Object.freeze([
  {
    id: 'ds-lgd-local-body-codes',
    title: 'LGD State, District & Urban Local Body Code Directory',
    owner: 'Ministry of Panchayati Raj (LGD Division)',
    publishingAuthority: 'Local Government Directory (LGD) National Custodian',
    authorityPortalUrl: 'https://lgdirectory.gov.in/',
    sourceUrl: 'https://lgdirectory.gov.in/downloadDirectory.do',
    publicationFrequency: 'monthly',
    licence: 'GODL-India',
    jurisdiction: 'All India',
    domainTag: 'Geographic Codes',
    description:
      'Reference directory mapping state, district, and municipal local-body LGD codes with baseline 2011 census ward population figures.',
    uniqueKeyFields: ['lgd_code'],
    geoField: 'state_code',
    schema: [
      { name: 'lgd_code', type: 'string', required: true, pattern: '^LGD-\\d{4,6}$', description: 'Unique LGD local body code' },
      { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true, description: 'Two-digit LGD State/UT code (01-38)' },
      { name: 'district_code', type: 'string', required: true, pattern: '^\\d{3}$', geoCode: true, description: 'Three-digit LGD district code' },
      { name: 'local_body_name', type: 'string', required: true, description: 'Official name of urban/rural local body' },
      { name: 'ward_population', type: 'number', required: true, min: 100, max: 500000, description: 'Recorded reference population per ward/unit' },
      { name: 'effective_from', type: 'date', required: true, minDate: '1950-01-01', maxDate: '2026-12-31', description: 'Effective notification date (YYYY-MM-DD)' },
    ],
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    retrievedAt: '2026-12-20',
    currentVersionId: 'ds-lgd-local-body-codes@v1.2.0',
    versions: [
      buildImmutableSeedVersion({
        datasetId: 'ds-lgd-local-body-codes',
        versionId: 'ds-lgd-local-body-codes@v1.0.0',
        versionLabel: 'v1.0.0',
        parentVersionId: null,
        publishedAt: '2026-10-01',
        retrievedAt: '2026-10-03',
        licence: 'GODL-India',
        sourceUrl: 'https://lgdirectory.gov.in/downloadDirectory.do',
        schema: [
          { name: 'lgd_code', type: 'string', required: true, pattern: '^LGD-\\d{4,6}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'district_code', type: 'string', required: true, pattern: '^\\d{3}$', geoCode: true },
          { name: 'local_body_name', type: 'string', required: true },
          { name: 'ward_population', type: 'number', required: true, min: 100, max: 500000 },
          { name: 'effective_from', type: 'date', required: true, minDate: '1950-01-01', maxDate: '2026-12-31' },
        ],
        changeSummary: 'Initial verified October 2026 snapshot across 6 sample local bodies.',
        rows: [
          { lgd_code: 'LGD-27001', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward A', ward_population: 48200, effective_from: '2024-04-01' },
          { lgd_code: 'LGD-27002', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward B', ward_population: 51400, effective_from: '2024-04-01' },
          { lgd_code: 'LGD-07001', state_code: '07', district_code: '095', local_body_name: 'South Delhi Zone 1', ward_population: 62300, effective_from: '2023-01-15' },
          { lgd_code: 'LGD-29001', state_code: '29', district_code: '572', local_body_name: 'Bengaluru East Zone 4', ward_population: 54900, effective_from: '2024-07-01' },
          { lgd_code: 'LGD-09001', state_code: '09', district_code: '157', local_body_name: 'Lucknow Central Ward 3', ward_population: 44100, effective_from: '2023-11-10' },
          { lgd_code: 'LGD-33001', state_code: '33', district_code: '603', local_body_name: 'Chennai North Zone 2', ward_population: 58700, effective_from: '2024-02-20' },
        ],
      }),
      buildImmutableSeedVersion({
        datasetId: 'ds-lgd-local-body-codes',
        versionId: 'ds-lgd-local-body-codes@v1.1.0',
        versionLabel: 'v1.1.0',
        parentVersionId: 'ds-lgd-local-body-codes@v1.0.0',
        publishedAt: '2026-11-02',
        retrievedAt: '2026-11-04',
        licence: 'GODL-India',
        sourceUrl: 'https://lgdirectory.gov.in/downloadDirectory.do',
        schema: [
          { name: 'lgd_code', type: 'string', required: true, pattern: '^LGD-\\d{4,6}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'district_code', type: 'string', required: true, pattern: '^\\d{3}$', geoCode: true },
          { name: 'local_body_name', type: 'string', required: true },
          { name: 'ward_population', type: 'number', required: true, min: 100, max: 500000 },
          { name: 'effective_from', type: 'date', required: true, minDate: '1950-01-01', maxDate: '2026-12-31' },
        ],
        changeSummary: 'November 2026 scheduled revision adding Ward C in Pune.',
        rows: [
          { lgd_code: 'LGD-27001', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward A', ward_population: 48200, effective_from: '2024-04-01' },
          { lgd_code: 'LGD-27002', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward B', ward_population: 51400, effective_from: '2024-04-01' },
          { lgd_code: 'LGD-27003', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward C', ward_population: 49800, effective_from: '2026-11-01' },
          { lgd_code: 'LGD-07001', state_code: '07', district_code: '095', local_body_name: 'South Delhi Zone 1', ward_population: 62300, effective_from: '2023-01-15' },
          { lgd_code: 'LGD-29001', state_code: '29', district_code: '572', local_body_name: 'Bengaluru East Zone 4', ward_population: 54900, effective_from: '2024-07-01' },
          { lgd_code: 'LGD-09001', state_code: '09', district_code: '157', local_body_name: 'Lucknow Central Ward 3', ward_population: 44100, effective_from: '2023-11-10' },
          { lgd_code: 'LGD-33001', state_code: '33', district_code: '603', local_body_name: 'Chennai North Zone 2', ward_population: 58700, effective_from: '2024-02-20' },
        ],
      }),
      buildImmutableSeedVersion({
        datasetId: 'ds-lgd-local-body-codes',
        versionId: 'ds-lgd-local-body-codes@v1.2.0',
        versionLabel: 'v1.2.0',
        parentVersionId: 'ds-lgd-local-body-codes@v1.1.0',
        publishedAt: '2026-12-18',
        retrievedAt: '2026-12-20',
        licence: 'GODL-India',
        sourceUrl: 'https://lgdirectory.gov.in/downloadDirectory.do',
        schema: [
          { name: 'lgd_code', type: 'string', required: true, pattern: '^LGD-\\d{4,6}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'district_code', type: 'string', required: true, pattern: '^\\d{3}$', geoCode: true },
          { name: 'local_body_name', type: 'string', required: true },
          { name: 'ward_population', type: 'number', required: true, min: 100, max: 500000 },
          { name: 'effective_from', type: 'date', required: true, minDate: '1950-01-01', maxDate: '2026-12-31' },
        ],
        changeSummary:
          'December 2026 ingestion: contains duplicate LGD-27002, invalid state_code 99, blank local_body_name, and high-population outlier.',
        rows: [
          { lgd_code: 'LGD-27001', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward A', ward_population: 48200, effective_from: '2024-04-01' },
          { lgd_code: 'LGD-27002', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward B', ward_population: 51400, effective_from: '2024-04-01' },
          { lgd_code: 'LGD-27002', state_code: '99', district_code: '490', local_body_name: '', ward_population: 51400, effective_from: '2024-04-01' },
          { lgd_code: 'LGD-27003', state_code: '27', district_code: '490', local_body_name: 'Pune Municipal Ward C', ward_population: 49800, effective_from: '2026-11-01' },
          { lgd_code: 'LGD-07001', state_code: '07', district_code: '095', local_body_name: 'South Delhi Zone 1', ward_population: 62300, effective_from: '2023-01-15' },
          { lgd_code: 'LGD-29001', state_code: '29', district_code: '572', local_body_name: 'Bengaluru East Zone 4', ward_population: 54900, effective_from: '2024-07-01' },
          { lgd_code: 'LGD-09001', state_code: '09', district_code: '157', local_body_name: 'Lucknow Central Ward 3', ward_population: 44100, effective_from: '2023-11-10' },
          { lgd_code: 'LGD-33001', state_code: '33', district_code: '603', local_body_name: 'Chennai North Zone 2', ward_population: 380000, effective_from: '2024-02-20' },
        ],
      }),
    ],
  },
  {
    id: 'ds-nfsa-fps-allocation',
    title: 'NFSA Fair Price Shop (FPS) Monthly Commodity Allocation Register',
    owner: 'Department of Food & Public Distribution',
    publishingAuthority: 'NFSA Transparency Portal Custodian',
    authorityPortalUrl: 'https://nfsa.gov.in/',
    sourceUrl: 'https://data.gov.in/catalog/nfsa-fair-price-shop-allocation',
    publicationFrequency: 'monthly',
    licence: 'GODL-India',
    jurisdiction: 'Maharashtra & Karnataka (Sample Cohort)',
    domainTag: 'Food & PDS',
    description:
      'Monthly commodity allocation quantities (kg) per Fair Price Shop with state and district codes.',
    uniqueKeyFields: ['fps_id', 'allocation_month'],
    geoField: 'state_code',
    schema: [
      { name: 'fps_id', type: 'string', required: true, pattern: '^FPS-[A-Z]{2}-\\d{4}$' },
      { name: 'allocation_month', type: 'string', required: true, pattern: '^\\d{4}-\\d{2}$' },
      { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
      { name: 'wheat_kg', type: 'number', required: true, min: 0, max: 50000 },
      { name: 'rice_kg', type: 'number', required: true, min: 0, max: 50000 },
    ],
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    retrievedAt: '2026-12-19',
    currentVersionId: 'ds-nfsa-fps-allocation@v2026.11',
    versions: [
      buildImmutableSeedVersion({
        datasetId: 'ds-nfsa-fps-allocation',
        versionId: 'ds-nfsa-fps-allocation@v2026.10',
        versionLabel: 'v2026.10',
        parentVersionId: null,
        publishedAt: '2026-10-10',
        retrievedAt: '2026-10-12',
        licence: 'GODL-India',
        sourceUrl: 'https://data.gov.in/catalog/nfsa-fair-price-shop-allocation',
        schema: [
          { name: 'fps_id', type: 'string', required: true, pattern: '^FPS-[A-Z]{2}-\\d{4}$' },
          { name: 'allocation_month', type: 'string', required: true, pattern: '^\\d{4}-\\d{2}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'wheat_kg', type: 'number', required: true, min: 0, max: 50000 },
          { name: 'rice_kg', type: 'number', required: true, min: 0, max: 50000 },
        ],
        changeSummary: 'October 2026 baseline allocation snapshot.',
        rows: [
          { fps_id: 'FPS-MH-1001', allocation_month: '2026-10', state_code: '27', wheat_kg: 4200, rice_kg: 3100 },
          { fps_id: 'FPS-MH-1002', allocation_month: '2026-10', state_code: '27', wheat_kg: 3900, rice_kg: 2800 },
          { fps_id: 'FPS-KA-2001', allocation_month: '2026-10', state_code: '29', wheat_kg: 2600, rice_kg: 5200 },
          { fps_id: 'FPS-KA-2002', allocation_month: '2026-10', state_code: '29', wheat_kg: 2450, rice_kg: 4950 },
        ],
      }),
      buildImmutableSeedVersion({
        datasetId: 'ds-nfsa-fps-allocation',
        versionId: 'ds-nfsa-fps-allocation@v2026.11',
        versionLabel: 'v2026.11',
        parentVersionId: 'ds-nfsa-fps-allocation@v2026.10',
        publishedAt: '2026-11-15',
        retrievedAt: '2026-12-19',
        licence: 'GODL-India',
        sourceUrl: 'https://data.gov.in/catalog/nfsa-fair-price-shop-allocation',
        schema: [
          { name: 'fps_id', type: 'string', required: true, pattern: '^FPS-[A-Z]{2}-\\d{4}$' },
          { name: 'allocation_month', type: 'string', required: true, pattern: '^\\d{4}-\\d{2}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'wheat_kg', type: 'number', required: true, min: 0, max: 50000 },
          { name: 'rice_kg', type: 'number', required: true, min: 0, max: 50000 },
        ],
        changeSummary: 'November 2026 release: negative wheat_kg entry plus 75% row count expansion.',
        rows: [
          { fps_id: 'FPS-MH-1001', allocation_month: '2026-11', state_code: '27', wheat_kg: 4300, rice_kg: 3200 },
          { fps_id: 'FPS-MH-1002', allocation_month: '2026-11', state_code: '27', wheat_kg: -120, rice_kg: 2900 },
          { fps_id: 'FPS-KA-2001', allocation_month: '2026-11', state_code: '29', wheat_kg: 2700, rice_kg: 5300 },
          { fps_id: 'FPS-KA-2002', allocation_month: '2026-11', state_code: '29', wheat_kg: 2550, rice_kg: 5050 },
          { fps_id: 'FPS-KA-2003', allocation_month: '2026-11', state_code: '29', wheat_kg: 2900, rice_kg: 5100 },
          { fps_id: 'FPS-KA-2004', allocation_month: '2026-11', state_code: '29', wheat_kg: 3100, rice_kg: 5400 },
          { fps_id: 'FPS-KA-2005', allocation_month: '2026-11', state_code: '29', wheat_kg: 2800, rice_kg: 5250 },
        ],
      }),
    ],
  },
  {
    id: 'ds-municipal-water-quality-samples',
    title: 'Municipal Drinking Water Quality Ward Sample Register',
    owner: 'Municipal Public Health Engineering Department',
    publishingAuthority: 'CPCB & Municipal Water Testing Open Data Desk',
    authorityPortalUrl: 'https://cpcb.nic.in/',
    sourceUrl: 'https://cpcb.nic.in/water-quality-data/',
    publicationFrequency: 'quarterly',
    licence: 'CC-BY-4.0',
    jurisdiction: 'Delhi & Uttar Pradesh',
    domainTag: 'Environment & Water',
    description:
      'Quarterly treated drinking water pH and residual chlorine observations by municipal ward.',
    uniqueKeyFields: ['sample_id'],
    geoField: 'state_code',
    schema: [
      { name: 'sample_id', type: 'string', required: true, pattern: '^WQS-\\d{5}$' },
      { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
      { name: 'ph_reading', type: 'number', required: true, min: 0, max: 14 },
      { name: 'residual_chlorine_mg_l', type: 'number', required: true, min: 0, max: 5 },
      { name: 'sampled_on', type: 'date', required: true, minDate: '2020-01-01', maxDate: '2026-12-31' },
    ],
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    retrievedAt: '2026-12-18',
    currentVersionId: 'ds-municipal-water-quality-samples@v2.0',
    versions: [
      buildImmutableSeedVersion({
        datasetId: 'ds-municipal-water-quality-samples',
        versionId: 'ds-municipal-water-quality-samples@v1.0',
        versionLabel: 'v1.0',
        parentVersionId: null,
        publishedAt: '2026-07-05',
        retrievedAt: '2026-07-08',
        licence: 'CC-BY-4.0',
        sourceUrl: 'https://cpcb.nic.in/water-quality-data/',
        schema: [
          { name: 'sample_id', type: 'string', required: true, pattern: '^WQS-\\d{5}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'ph_level', type: 'number', required: true, min: 0, max: 14 },
          { name: 'residual_chlorine_mg_l', type: 'number', required: true, min: 0, max: 5 },
          { name: 'sampled_on', type: 'date', required: true, minDate: '2020-01-01', maxDate: '2026-12-31' },
        ],
        changeSummary: 'Q3 2026 baseline using column name ph_level.',
        rows: [
          { sample_id: 'WQS-10101', state_code: '07', ph_level: 7.2, residual_chlorine_mg_l: 0.4, sampled_on: '2026-07-01' },
          { sample_id: 'WQS-10102', state_code: '07', ph_level: 7.4, residual_chlorine_mg_l: 0.3, sampled_on: '2026-07-02' },
          { sample_id: 'WQS-20101', state_code: '09', ph_level: 7.1, residual_chlorine_mg_l: 0.5, sampled_on: '2026-07-02' },
        ],
      }),
      buildImmutableSeedVersion({
        datasetId: 'ds-municipal-water-quality-samples',
        versionId: 'ds-municipal-water-quality-samples@v2.0',
        versionLabel: 'v2.0',
        parentVersionId: 'ds-municipal-water-quality-samples@v1.0',
        publishedAt: '2026-12-15',
        retrievedAt: '2026-12-18',
        licence: 'CC-BY-4.0',
        sourceUrl: 'https://cpcb.nic.in/water-quality-data/',
        schema: [
          { name: 'sample_id', type: 'string', required: true, pattern: '^WQS-\\d{5}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'ph_reading', type: 'number', required: true, min: 0, max: 14 },
          { name: 'residual_chlorine_mg_l', type: 'number', required: true, min: 0, max: 5 },
          { name: 'sampled_on', type: 'date', required: true, minDate: '2020-01-01', maxDate: '2026-12-31' },
        ],
        changeSummary: 'Q4 2026 schema rename (ph_level -> ph_reading) and one invalid pH > 14 entry.',
        rows: [
          { sample_id: 'WQS-10101', state_code: '07', ph_reading: 7.3, residual_chlorine_mg_l: 0.4, sampled_on: '2026-12-10' },
          { sample_id: 'WQS-10102', state_code: '07', ph_reading: 16.4, residual_chlorine_mg_l: 0.3, sampled_on: '2026-12-11' },
          { sample_id: 'WQS-20101', state_code: '09', ph_reading: 7.0, residual_chlorine_mg_l: 0.45, sampled_on: '2026-12-12' },
        ],
      }),
    ],
  },
  {
    id: 'ds-cpgrams-disposal-turnaround',
    title: 'Public Grievance Disposal Turnaround Summary',
    owner: 'Department of Administrative Reforms & Public Grievances',
    publishingAuthority: 'CPGRAMS Open Analytics Unit',
    authorityPortalUrl: 'https://pgportal.gov.in/',
    sourceUrl: 'https://data.gov.in/resource/cpgrams-monthly-disposal',
    publicationFrequency: 'monthly',
    licence: 'Unknown',
    jurisdiction: 'All India',
    domainTag: 'Grievance & SLA',
    description:
      'Monthly summary of grievance receipts and average disposal turnaround days (licence not explicitly attached on portal mirror).',
    uniqueKeyFields: ['ministry_code', 'period_month'],
    geoField: 'state_code',
    schema: [
      { name: 'ministry_code', type: 'string', required: true, pattern: '^MIN-[A-Z]{2,6}$' },
      { name: 'period_month', type: 'string', required: true, pattern: '^\\d{4}-\\d{2}$' },
      { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8]|00)$', geoCode: true },
      { name: 'avg_disposal_days', type: 'number', required: true, min: 0, max: 365 },
      { name: 'grievances_closed', type: 'number', required: true, min: 0, max: 5000000 },
    ],
    reviewStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
    retrievedAt: '2026-12-16',
    currentVersionId: 'ds-cpgrams-disposal-turnaround@v1.1',
    versions: [
      buildImmutableSeedVersion({
        datasetId: 'ds-cpgrams-disposal-turnaround',
        versionId: 'ds-cpgrams-disposal-turnaround@v1.0',
        versionLabel: 'v1.0',
        parentVersionId: null,
        publishedAt: '2026-10-15',
        retrievedAt: '2026-10-16',
        licence: 'Unknown',
        sourceUrl: 'https://data.gov.in/resource/cpgrams-monthly-disposal',
        schema: [
          { name: 'ministry_code', type: 'string', required: true, pattern: '^MIN-[A-Z]{2,6}$' },
          { name: 'period_month', type: 'string', required: true, pattern: '^\\d{4}-\\d{2}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8]|00)$', geoCode: true },
          { name: 'avg_disposal_days', type: 'number', required: true, min: 0, max: 365 },
          { name: 'grievances_closed', type: 'number', required: true, min: 0, max: 5000000 },
        ],
        changeSummary: 'October 2026 summary with complete disposal turnaround days.',
        rows: [
          { ministry_code: 'MIN-FIN', period_month: '2026-10', state_code: '00', avg_disposal_days: 14, grievances_closed: 18400 },
          { ministry_code: 'MIN-HLT', period_month: '2026-10', state_code: '00', avg_disposal_days: 19, grievances_closed: 9200 },
          { ministry_code: 'MIN-LAB', period_month: '2026-10', state_code: '00', avg_disposal_days: 17, grievances_closed: 11500 },
          { ministry_code: 'MIN-EDU', period_month: '2026-10', state_code: '00', avg_disposal_days: 12, grievances_closed: 8100 },
        ],
      }),
      buildImmutableSeedVersion({
        datasetId: 'ds-cpgrams-disposal-turnaround',
        versionId: 'ds-cpgrams-disposal-turnaround@v1.1',
        versionLabel: 'v1.1',
        parentVersionId: 'ds-cpgrams-disposal-turnaround@v1.0',
        publishedAt: '2026-12-12',
        retrievedAt: '2026-12-16',
        licence: 'Unknown',
        sourceUrl: 'https://data.gov.in/resource/cpgrams-monthly-disposal',
        schema: [
          { name: 'ministry_code', type: 'string', required: true, pattern: '^MIN-[A-Z]{2,6}$' },
          { name: 'period_month', type: 'string', required: true, pattern: '^\\d{4}-\\d{2}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8]|00)$', geoCode: true },
          { name: 'avg_disposal_days', type: 'number', required: true, min: 0, max: 365 },
          { name: 'grievances_closed', type: 'number', required: true, min: 0, max: 5000000 },
        ],
        changeSummary: 'December 2026 release: missing avg_disposal_days in 2 of 5 records and closure-volume outlier.',
        rows: [
          { ministry_code: 'MIN-FIN', period_month: '2026-12', state_code: '00', avg_disposal_days: 15, grievances_closed: 19000 },
          { ministry_code: 'MIN-HLT', period_month: '2026-12', state_code: '00', avg_disposal_days: null, grievances_closed: 9500 },
          { ministry_code: 'MIN-LAB', period_month: '2026-12', state_code: '00', avg_disposal_days: null, grievances_closed: 12100 },
          { ministry_code: 'MIN-EDU', period_month: '2026-12', state_code: '00', avg_disposal_days: 13, grievances_closed: 8400 },
          { ministry_code: 'MIN-TEL', period_month: '2026-12', state_code: '00', avg_disposal_days: 11, grievances_closed: 145000 },
        ],
      }),
    ],
  },
  {
    id: 'ds-udise-school-accessibility',
    title: 'UDISE+ Public School Accessibility Facilities Snapshot',
    owner: 'Department of School Education & Literacy',
    publishingAuthority: 'UDISE+ Public Dissemination Cell',
    authorityPortalUrl: 'https://udiseplus.gov.in/',
    sourceUrl: 'https://udiseplus.gov.in/data-releases/accessibility-2025-26',
    publicationFrequency: 'annual',
    licence: 'GODL-India',
    jurisdiction: 'Tamil Nadu & Maharashtra',
    domainTag: 'Education & Accessibility',
    description:
      'Annual facility indicators tracking ramps, accessible toilets, and total enrolled students across sample government schools.',
    uniqueKeyFields: ['udise_school_code'],
    geoField: 'state_code',
    schema: [
      { name: 'udise_school_code', type: 'string', required: true, pattern: '^\\d{11}$' },
      { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
      { name: 'has_ramp', type: 'string', required: true, enum: ['yes', 'no'] },
      { name: 'accessible_toilets', type: 'number', required: true, min: 0, max: 50 },
    ],
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    retrievedAt: '2026-12-21',
    currentVersionId: 'ds-udise-school-accessibility@v2.0',
    versions: [
      buildImmutableSeedVersion({
        datasetId: 'ds-udise-school-accessibility',
        versionId: 'ds-udise-school-accessibility@v1.0',
        versionLabel: '2025-26-r1',
        parentVersionId: null,
        publishedAt: '2026-08-20',
        retrievedAt: '2026-08-25',
        licence: 'GODL-India',
        sourceUrl: 'https://udiseplus.gov.in/data-releases/accessibility-2025-26',
        schema: [
          { name: 'udise_school_code', type: 'string', required: true, pattern: '^\\d{11}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'has_ramp', type: 'string', required: true, enum: ['yes', 'no'] },
          { name: 'accessible_toilets', type: 'number', required: true, min: 0, max: 50 },
        ],
        changeSummary: 'Initial 2025-26 release with missing has_ramp flag on one school.',
        rows: [
          { udise_school_code: '33010100101', state_code: '33', has_ramp: 'yes', accessible_toilets: 2 },
          { udise_school_code: '33010100102', state_code: '33', has_ramp: '', accessible_toilets: 1 },
          { udise_school_code: '27250100201', state_code: '27', has_ramp: 'yes', accessible_toilets: 3 },
        ],
      }),
      buildImmutableSeedVersion({
        datasetId: 'ds-udise-school-accessibility',
        versionId: 'ds-udise-school-accessibility@v2.0',
        versionLabel: '2025-26-r2',
        parentVersionId: 'ds-udise-school-accessibility@v1.0',
        publishedAt: '2026-12-19',
        retrievedAt: '2026-12-21',
        licence: 'GODL-India',
        sourceUrl: 'https://udiseplus.gov.in/data-releases/accessibility-2025-26',
        schema: [
          { name: 'udise_school_code', type: 'string', required: true, pattern: '^\\d{11}$' },
          { name: 'state_code', type: 'string', required: true, pattern: '^(?:0[1-9]|[12][0-9]|3[0-8])$', geoCode: true },
          { name: 'has_ramp', type: 'string', required: true, enum: ['yes', 'no'] },
          { name: 'accessible_toilets', type: 'number', required: true, min: 0, max: 50 },
        ],
        changeSummary: 'Published custodian correction filling missing has_ramp value for school 33010100102.',
        rows: [
          { udise_school_code: '33010100101', state_code: '33', has_ramp: 'yes', accessible_toilets: 2 },
          { udise_school_code: '33010100102', state_code: '33', has_ramp: 'no', accessible_toilets: 1 },
          { udise_school_code: '27250100201', state_code: '27', has_ramp: 'yes', accessible_toilets: 3 },
        ],
      }),
    ],
  },
]);

export const SEED_CORRECTION_REQUESTS = Object.freeze([
  {
    id: 'dqcr-2026-101',
    datasetId: 'ds-lgd-local-body-codes',
    versionId: 'ds-lgd-local-body-codes@v1.2.0',
    targetChecksum: SEED_DATASETS[0].versions[2].contentChecksum,
    publishingAuthority: 'Local Government Directory (LGD) National Custodian',
    authorityPortalUrl: 'https://lgdirectory.gov.in/',
    issueCategory: 'inconsistent_geo_codes',
    affectedField: 'state_code',
    affectedKeys: ['LGD-27002'],
    classification: FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR,
    status: CORRECTION_REQUEST_STATUSES.UNDER_REVIEW,
    summary:
      'Duplicate LGD-27002 entry carries state_code 99 (outside valid Indian LGD state code 01-38 range) and empty local_body_name.',
    proposedCorrectionNote:
      'Remove duplicate row for LGD-27002 or assign distinct LGD identifier with valid Maharashtra state_code 27.',
    submittedAt: '2026-12-21T09:30:00.000Z',
    updatedAt: '2026-12-22T11:15:00.000Z',
    statusNote: 'Evidence bundle exported; queued for LGD state nodal officer verification.',
  },
  {
    id: 'dqcr-2026-102',
    datasetId: 'ds-udise-school-accessibility',
    versionId: 'ds-udise-school-accessibility@v1.0',
    targetChecksum: SEED_DATASETS[4].versions[0].contentChecksum,
    publishingAuthority: 'UDISE+ Public Dissemination Cell',
    authorityPortalUrl: 'https://udiseplus.gov.in/',
    issueCategory: 'missing_mandatory_fields',
    affectedField: 'has_ramp',
    affectedKeys: ['33010100102'],
    classification: FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR,
    status: CORRECTION_REQUEST_STATUSES.RESOLVED_UPDATED,
    summary: 'Missing has_ramp boolean indicator for school UDISE 33010100102 in release 2025-26-r1.',
    proposedCorrectionNote: 'Populate yes/no value from verified district school inspection return.',
    submittedAt: '2026-09-04T08:00:00.000Z',
    updatedAt: '2026-12-19T16:40:00.000Z',
    statusNote: 'Custodian published updated snapshot 2025-26-r2 with has_ramp = no.',
  },
  {
    id: 'dqcr-2026-103',
    datasetId: 'ds-nfsa-fps-allocation',
    versionId: 'ds-nfsa-fps-allocation@v2026.11',
    targetChecksum: SEED_DATASETS[1].versions[1].contentChecksum,
    publishingAuthority: 'NFSA Transparency Portal Custodian',
    authorityPortalUrl: 'https://nfsa.gov.in/',
    issueCategory: 'invalid_value_range',
    affectedField: 'wheat_kg',
    affectedKeys: ['FPS-MH-1002|2026-11'],
    classification: FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR,
    status: CORRECTION_REQUEST_STATUSES.SUBMITTED,
    summary: 'Negative wheat_kg (-120) recorded for FPS-MH-1002 in November 2026 allocation table.',
    proposedCorrectionNote: 'Correct sign/unit error in monthly dispatch feed and republish signed revision.',
    submittedAt: '2026-12-20T14:20:00.000Z',
    updatedAt: '2026-12-20T14:20:00.000Z',
    statusNote: 'Prepared and logged for NFSA transparency desk transmission.',
  },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'Dataset Provenance',
    plainDefinition:
      'Who owns and publishes the dataset, which official URL it came from, when it was retrieved, its publication cadence, and its reuse licence.',
  },
  {
    term: 'Immutable Version Checksum (SHA-256)',
    plainDefinition:
      'A cryptographic fingerprint generated from exact version rows and metadata so analysts can verify a dataset snapshot has not silently changed.',
  },
  {
    term: 'Confirmed Source Error',
    plainDefinition:
      'A deterministic, rule-proven defect in the published data (such as a negative quantity, impossible pH > 14, invalid LGD code, duplicate primary key, or missing required column).',
  },
  {
    term: 'Statistical Anomaly',
    plainDefinition:
      'A sharp shift in row count, distribution, or numeric outlier compared with historical norms. Requires custodian review and is NEVER labelled fraud or misconduct automatically.',
  },
  {
    term: 'Cross-Version Drift',
    plainDefinition:
      'Changes between two versions of the same dataset — including schema column renames, row-count jumps, null-rate spikes, or geographic coverage shifts.',
  },
  {
    term: 'Correction Evidence Bundle',
    plainDefinition:
      'A downloadable packet addressed to the publishing authority citing exact dataset version, SHA-256 checksum, retrieval date, reproducible rule outputs, and version diffs.',
  },
]);

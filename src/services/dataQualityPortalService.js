/**
 * @file dataQualityPortalService.js
 * @description Domain engine for the Public Civic Data Quality, Correction Request and
 * Dataset Version Lineage Portal (#4906).
 *
 * Works identically in browser (Vite) and plain Node ESM (api/[...path].js).
 * Zero source-dataset mutation, strict separation of statistical anomalies from confirmed
 * source errors, and hard prohibition on automatic fraud/misconduct labelling.
 */

import {
  CORRECTION_ISSUE_CATEGORIES,
  CORRECTION_REQUEST_STATUSES,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RULE_CONFIG,
  FINDING_CLASSIFICATIONS,
  FINDING_SEVERITIES,
  FORBIDDEN_ACCUSATORY_TERMS,
  GLOSSARY_TERMS,
  JOURNEY_STATES,
  NON_MODIFICATION_NOTICE,
  PUBLICATION_FREQUENCIES,
  RECOGNIZED_LICENCES,
  RULE_CATEGORIES,
  SCHEMA_VERSION,
  SEED_CORRECTION_REQUESTS,
  SEED_DATASETS,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  canonicalStableStringify,
  sha256HexSync,
} from '../data/dataQualityPortalData.js';
import { requirePermission } from './accessControl.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export {
  CORRECTION_ISSUE_CATEGORIES,
  CORRECTION_REQUEST_STATUSES,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RULE_CONFIG,
  FINDING_CLASSIFICATIONS,
  FINDING_SEVERITIES,
  FORBIDDEN_ACCUSATORY_TERMS,
  GLOSSARY_TERMS,
  JOURNEY_STATES,
  NON_MODIFICATION_NOTICE,
  PUBLICATION_FREQUENCIES,
  RECOGNIZED_LICENCES,
  RULE_CATEGORIES,
  SCHEMA_VERSION,
  SEED_CORRECTION_REQUESTS,
  SEED_DATASETS,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  canonicalStableStringify,
  sha256HexSync,
};

const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SHORTENER_HOST_RE = /^(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd|ow\.ly)$/i;
const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const VALID_FREQUENCIES = new Set(PUBLICATION_FREQUENCIES.map((f) => f.id));
const VALID_ISSUE_CATEGORIES = new Set(CORRECTION_ISSUE_CATEGORIES.map((c) => c.id));
const VALID_CORRECTION_STATUSES = new Set(Object.values(CORRECTION_REQUEST_STATUSES));
const VALID_REVIEW_STATES = new Set(Object.values(SOURCE_REVIEW_STATES));
const ALLOWED_MODERATION_ROLES = new Set(['admin', 'reviewer', 'approver']);

const PII_PATTERNS = [
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // 12-digit Aadhaar
  /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN
  /(?<![\d])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/, // Indian mobile number
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // Email
  /\b[A-Z]{4}0[A-Z0-9]{6}\b/i, // IFSC code
  /\b\d{11,18}\b/, // Unmasked 11-18 digit bank/account numbers
  /\b(?:otp|password|passcode|mpin|cvv|biometric|aadhaar|pan)\b\s*[:=#-]?\s*\S+/i,
  /\beyJ[A-Za-z0-9_-]{6,}(?:\.[A-Za-z0-9_-]+){0,2}/, // JWT
];

const FORBIDDEN_KEY_RE =
  /^(?:aadhaar\w*|aadhar\w*|pan\w*|phone|mobile|email|e_?mail|ifsc\w*|bank_?account\w*|full_?address|resident_?name|otp|password|passcode|pin|mpin|cvv|biometric\w*)$/i;

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const m = ISO_DAY_RE.exec(value.trim());
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function validateSourcePortalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, reason: 'Source URL is required.' };
  }
  const trimmed = rawUrl.trim();
  // eslint-disable-next-line no-control-regex -- control characters in URLs must be rejected
  if (/[\u0000-\u001f\s]/.test(trimmed)) {
    return { valid: false, reason: 'Source URL cannot contain spaces or control characters.' };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Source URL is malformed.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Source URL must use HTTPS.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Source URL must not embed credentials.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || IPV4_RE.test(host)) {
    return { valid: false, reason: 'Source URL cannot target local or raw IP addresses.' };
  }
  if (SHORTENER_HOST_RE.test(host)) {
    return { valid: false, reason: 'URL shorteners are not accepted for source provenance.' };
  }
  return { valid: true, url: parsed.toString(), hostname: host };
}

export function hasForbiddenDataQualityPII(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') {
    return PII_PATTERNS.some((re) => re.test(value));
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenDataQualityPII(item));
  }
  if (typeof value === 'object') {
    return Object.entries(value).some(([key, val]) => {
      if (FORBIDDEN_KEY_RE.test(key) && val !== undefined && val !== null && String(val).trim() !== '') {
        return true;
      }
      return hasForbiddenDataQualityPII(val);
    });
  }
  return false;
}

export function resolveLicenceInfo(rawLicence) {
  const normalized = String(rawLicence || '').trim();
  if (!normalized || normalized.toLowerCase() === 'unknown') {
    return { ...RECOGNIZED_LICENCES.UNKNOWN };
  }
  const match = Object.values(RECOGNIZED_LICENCES).find(
    (entry) => entry.id.toLowerCase() === normalized.toLowerCase()
  );
  if (match) return { ...match };
  return {
    id: sanitizePlainText(normalized, { max: 80 }),
    label: sanitizePlainText(normalized, { max: 120 }),
    attributionRequired: true,
    url: '',
  };
}

export function computeStableId(prefix, seedText) {
  return `${prefix}-${sha256HexSync(seedText).slice(0, 12)}`;
}

/**
 * Strips any accusatory fraud/misconduct framing so anomalies remain strictly analytical.
 */
export function enforceNeutralLanguage(text, fallback = '') {
  const cleaned = sanitizePlainText(String(text || ''), { max: 1200 });
  if (!cleaned) return fallback;
  const lower = cleaned.toLowerCase();
  const hasAccusatory = FORBIDDEN_ACCUSATORY_TERMS.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
  });
  if (!hasAccusatory) return cleaned;
  let neutral = cleaned;
  for (const term of FORBIDDEN_ACCUSATORY_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    neutral = neutral.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), 'statistical variance requiring review');
  }
  return neutral;
}

/**
 * Builds an immutable version snapshot with deterministic SHA-256 content and metadata checksums.
 */
export function createImmutableVersion({
  datasetId,
  versionLabel,
  parentVersionId = null,
  publishedAt,
  retrievedAt,
  licence = 'Unknown',
  sourceUrl,
  schema = [],
  changeSummary = '',
  rows = [],
}) {
  if (!datasetId || !versionLabel) {
    throw new Error('datasetId and versionLabel are required to create a dataset version.');
  }
  if (!isValidIsoDate(retrievedAt)) {
    throw new Error('retrievedAt must be a real YYYY-MM-DD date.');
  }
  const urlCheck = validateSourcePortalUrl(sourceUrl);
  if (!urlCheck.valid) {
    throw new Error(urlCheck.reason);
  }
  if (!Array.isArray(schema) || schema.length === 0) {
    throw new Error('Schema definition with at least one column is required.');
  }
  if (!Array.isArray(rows)) {
    throw new Error('Version rows must be an array.');
  }

  const safeLabel = sanitizePlainText(String(versionLabel).trim(), { max: 40 });
  const versionId = `${datasetId}@${safeLabel}`;
  const cleanSchema = schema.map((col) =>
    Object.freeze({
      name: sanitizePlainText(String(col.name || '').trim(), { max: 64 }),
      type: ['string', 'number', 'date', 'boolean'].includes(col.type) ? col.type : 'string',
      required: Boolean(col.required),
      geoCode: Boolean(col.geoCode),
      ...(col.pattern ? { pattern: String(col.pattern) } : {}),
      ...(typeof col.min === 'number' ? { min: col.min } : {}),
      ...(typeof col.max === 'number' ? { max: col.max } : {}),
      ...(col.minDate ? { minDate: String(col.minDate) } : {}),
      ...(col.maxDate ? { maxDate: String(col.maxDate) } : {}),
      ...(Array.isArray(col.enum) ? { enum: Object.freeze([...col.enum]) } : {}),
    })
  );

  const frozenRows = Object.freeze(
    rows.map((row) => {
      const cloned = {};
      for (const [k, v] of Object.entries(row || {})) {
        cloned[k] = typeof v === 'string' ? sanitizePlainText(v, { max: 300 }) : v;
      }
      return Object.freeze(cloned);
    })
  );

  const licenceInfo = resolveLicenceInfo(licence);
  const contentChecksum = sha256HexSync(canonicalStableStringify(frozenRows));
  const envelope = {
    datasetId,
    versionId,
    versionLabel: safeLabel,
    parentVersionId: parentVersionId || null,
    publishedAt: isValidIsoDate(publishedAt) ? publishedAt : retrievedAt,
    retrievedAt,
    licence: licenceInfo.id,
    sourceUrl: urlCheck.url,
    schema: cleanSchema,
    rowCount: frozenRows.length,
    contentChecksum,
  };
  const metadataChecksum = sha256HexSync(canonicalStableStringify(envelope));

  return Object.freeze({
    ...envelope,
    changeSummary: sanitizePlainText(changeSummary || 'Registered dataset snapshot.', { max: 400 }),
    immutable: true,
    metadataChecksum,
    rows: frozenRows,
  });
}

/**
 * Verifies that an immutable dataset version's content and metadata match their SHA-256 checksums.
 */
export function verifyVersionIntegrity(version) {
  if (!version || typeof version !== 'object') {
    return { valid: false, reason: 'Version object missing.' };
  }
  const actualContent = sha256HexSync(canonicalStableStringify(version.rows || []));
  if (actualContent !== version.contentChecksum) {
    return {
      valid: false,
      reason: 'Content checksum mismatch: snapshot rows do not match recorded SHA-256 digest.',
      expectedContentChecksum: version.contentChecksum,
      actualContentChecksum: actualContent,
    };
  }
  const envelope = {
    datasetId: version.datasetId,
    versionId: version.versionId,
    versionLabel: version.versionLabel,
    parentVersionId: version.parentVersionId || null,
    publishedAt: version.publishedAt,
    retrievedAt: version.retrievedAt,
    licence: version.licence || 'Unknown',
    sourceUrl: version.sourceUrl,
    schema: version.schema || [],
    rowCount: Array.isArray(version.rows) ? version.rows.length : version.rowCount,
    contentChecksum: actualContent,
  };
  const actualMeta = sha256HexSync(canonicalStableStringify(envelope));
  if (actualMeta !== version.metadataChecksum) {
    return {
      valid: false,
      reason: 'Metadata checksum mismatch: immutable version provenance has been altered.',
      expectedMetadataChecksum: version.metadataChecksum,
      actualMetadataChecksum: actualMeta,
    };
  }
  return {
    valid: true,
    contentChecksum: actualContent,
    metadataChecksum: actualMeta,
  };
}

/**
 * Refuses attempts to mutate an existing published dataset version.
 */
export function assertVersionImmutable(existingVersion) {
  if (!existingVersion) return;
  const err = new Error(
    `Immutable version violation: version ${existingVersion.versionId} cannot be overwritten. Publish a new successor version instead.`
  );
  err.code = 'ERR_IMMUTABLE_VERSION';
  throw err;
}

/**
 * Appends a new immutable successor version to a dataset without modifying existing versions.
 */
export function appendImmutableDatasetVersion(dataset, versionPayload = {}, asOfDate = DEFAULT_REFERENCE_DATE) {
  if (!dataset || !Array.isArray(dataset.versions)) {
    throw new Error('Existing dataset is required.');
  }
  const versionLabel = sanitizePlainText(String(versionPayload.versionLabel || '').trim(), { max: 40 });
  if (!versionLabel) {
    throw new Error('versionLabel is required.');
  }
  const candidateId = `${dataset.id}@${versionLabel}`;
  const existing = dataset.versions.find(
    (v) => v.versionId === candidateId || v.versionLabel === versionLabel
  );
  assertVersionImmutable(existing);

  const retrievedAt = String(versionPayload.retrievedAt || asOfDate).trim();
  const nextVersion = createImmutableVersion({
    datasetId: dataset.id,
    versionLabel,
    parentVersionId: versionPayload.parentVersionId || dataset.currentVersionId,
    publishedAt: versionPayload.publishedAt || retrievedAt,
    retrievedAt,
    licence: versionPayload.licence || dataset.licence,
    sourceUrl: versionPayload.sourceUrl || dataset.sourceUrl,
    schema: Array.isArray(versionPayload.schema) && versionPayload.schema.length ? versionPayload.schema : dataset.schema,
    changeSummary: versionPayload.changeSummary || 'Published immutable successor version.',
    rows: versionPayload.rows || [],
  });

  const updatedDataset = Object.freeze({
    ...dataset,
    retrievedAt,
    currentVersionId: nextVersion.versionId,
    versions: Object.freeze([...dataset.versions, nextVersion]),
  });
  return { dataset: updatedDataset, version: nextVersion };
}

/**
 * Validates and builds a registered dataset record without modifying any source data.
 */
export function validateDatasetRegistration(input = {}, asOfDate = DEFAULT_REFERENCE_DATE) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Dataset registration payload must be an object.'] };
  }
  if (hasForbiddenDataQualityPII(input)) {
    return {
      ok: false,
      errors: ['Registration rejected: personal identifiers (Aadhaar, PAN, phone, email, IFSC, or tokens) are prohibited.'],
    };
  }

  const title = sanitizePlainText(String(input.title || '').trim(), { max: 180 });
  if (title.length < 4) errors.push('Dataset title is required (minimum 4 characters).');

  const owner = sanitizePlainText(String(input.owner || '').trim(), { max: 160 });
  if (owner.length < 3) errors.push('Dataset owner is required.');

  const publishingAuthority = sanitizePlainText(
    String(input.publishingAuthority || owner).trim(),
    { max: 160 }
  );

  const frequency = String(input.publicationFrequency || '').trim().toLowerCase();
  if (!VALID_FREQUENCIES.has(frequency)) {
    errors.push('Publication frequency must be one of: daily, weekly, monthly, quarterly, annual, ad_hoc.');
  }

  const urlCheck = validateSourcePortalUrl(input.sourceUrl);
  if (!urlCheck.valid) errors.push(urlCheck.reason);

  let authorityPortalUrl = urlCheck.valid ? urlCheck.url : '';
  if (input.authorityPortalUrl) {
    const portalCheck = validateSourcePortalUrl(input.authorityPortalUrl);
    if (!portalCheck.valid) errors.push(`Authority portal URL: ${portalCheck.reason}`);
    else authorityPortalUrl = portalCheck.url;
  }

  const retrievedAt = String(input.retrievedAt || asOfDate).trim();
  if (!isValidIsoDate(retrievedAt)) {
    errors.push('Retrieval date must be a real YYYY-MM-DD calendar date.');
  } else if (retrievedAt > asOfDate) {
    errors.push('Retrieval date cannot be in the future.');
  }

  const publishedAt = String(input.publishedAt || retrievedAt).trim();
  if (!isValidIsoDate(publishedAt)) {
    errors.push('Published date must be a real YYYY-MM-DD calendar date.');
  }

  const schema = Array.isArray(input.schema) ? input.schema : [];
  if (schema.length === 0) {
    errors.push('Dataset schema must declare at least one field.');
  } else {
    schema.forEach((col, idx) => {
      if (!col || !String(col.name || '').trim()) {
        errors.push(`Schema column #${idx + 1} is missing a field name.`);
      }
    });
  }

  const uniqueKeyFields = Array.isArray(input.uniqueKeyFields)
    ? input.uniqueKeyFields.map((f) => String(f || '').trim()).filter(Boolean)
    : [];

  const rows = Array.isArray(input.rows) ? input.rows : [];
  if (rows.length === 0) {
    errors.push('Include at least one synthetic or sample observation row to compute initial checksum and checks.');
  }

  const licenceInfo = resolveLicenceInfo(input.licence);

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const id =
    sanitizePlainText(String(input.id || '').trim(), { max: 80 }).replace(/[^a-zA-Z0-9_-]/g, '-') ||
    computeStableId('ds', `${title}|${owner}|${urlCheck.url}`);

  const initialVersion = createImmutableVersion({
    datasetId: id,
    versionLabel: sanitizePlainText(String(input.versionLabel || 'v1.0.0').trim(), { max: 32 }),
    parentVersionId: null,
    publishedAt,
    retrievedAt,
    licence: licenceInfo.id,
    sourceUrl: urlCheck.url,
    schema,
    changeSummary: input.changeSummary || 'Initial registered dataset version snapshot.',
    rows,
  });

  const dataset = Object.freeze({
    id,
    title,
    owner,
    publishingAuthority,
    authorityPortalUrl,
    sourceUrl: urlCheck.url,
    publicationFrequency: frequency,
    licence: licenceInfo.id,
    jurisdiction: sanitizePlainText(String(input.jurisdiction || 'All India').trim(), { max: 80 }),
    domainTag: sanitizePlainText(String(input.domainTag || 'Public Data').trim(), { max: 60 }),
    description: sanitizePlainText(String(input.description || title).trim(), { max: 500 }),
    uniqueKeyFields: Object.freeze(uniqueKeyFields.length ? uniqueKeyFields : [schema[0].name]),
    geoField: sanitizePlainText(String(input.geoField || 'state_code').trim(), { max: 64 }),
    schema: initialVersion.schema,
    reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    retrievedAt,
    currentVersionId: initialVersion.versionId,
    versions: Object.freeze([initialVersion]),
    readOnlySource: true,
  });

  return { ok: true, errors: [], dataset };
}

/**
 * Normalizes and validates configurable rule settings.
 */
export function normalizeRuleConfig(rawConfig = {}) {
  const clampNum = (val, fallback, min, max) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };
  return {
    ruleSetVersion: DEFAULT_RULE_CONFIG.ruleSetVersion,
    maxMissingRatio: clampNum(rawConfig.maxMissingRatio, DEFAULT_RULE_CONFIG.maxMissingRatio, 0, 1),
    checkDuplicateKeys:
      rawConfig.checkDuplicateKeys !== undefined ? Boolean(rawConfig.checkDuplicateKeys) : true,
    checkInvalidRanges:
      rawConfig.checkInvalidRanges !== undefined ? Boolean(rawConfig.checkInvalidRanges) : true,
    checkCrossVersionDrift:
      rawConfig.checkCrossVersionDrift !== undefined ? Boolean(rawConfig.checkCrossVersionDrift) : true,
    checkStatisticalOutliers:
      rawConfig.checkStatisticalOutliers !== undefined
        ? Boolean(rawConfig.checkStatisticalOutliers)
        : true,
    maxRowCountDeltaPct: clampNum(
      rawConfig.maxRowCountDeltaPct,
      DEFAULT_RULE_CONFIG.maxRowCountDeltaPct,
      1,
      500
    ),
    maxMissingJumpPct: clampNum(
      rawConfig.maxMissingJumpPct,
      DEFAULT_RULE_CONFIG.maxMissingJumpPct,
      0.5,
      100
    ),
    maxGeoShareShiftPct: clampNum(
      rawConfig.maxGeoShareShiftPct,
      DEFAULT_RULE_CONFIG.maxGeoShareShiftPct,
      1,
      100
    ),
    zScoreOutlierThreshold: clampNum(
      rawConfig.zScoreOutlierThreshold,
      DEFAULT_RULE_CONFIG.zScoreOutlierThreshold,
      1.2,
      10
    ),
  };
}

function isMissingValue(val) {
  return val === null || val === undefined || (typeof val === 'string' && val.trim() === '');
}

function buildCompositeKey(row, keyFields) {
  return keyFields.map((field) => String(row?.[field] ?? '<MISSING>')).join('|');
}

function buildGeoDistribution(rows, geoField) {
  const counts = {};
  let total = 0;
  for (const row of rows) {
    const code = row?.[geoField];
    if (isMissingValue(code)) continue;
    const key = String(code).trim();
    counts[key] = (counts[key] || 0) + 1;
    total += 1;
  }
  const shares = {};
  for (const [code, count] of Object.entries(counts)) {
    shares[code] = total > 0 ? Number(((count / total) * 100).toFixed(2)) : 0;
  }
  return { counts, shares, total };
}

/**
 * Compares two immutable versions of a dataset without mutating either snapshot.
 */
export function compareDatasetVersions(dataset, versionIdA, versionIdB) {
  if (!dataset || !Array.isArray(dataset.versions)) {
    throw new Error('Dataset with version history is required.');
  }
  const verA =
    dataset.versions.find((v) => v.versionId === versionIdA || v.versionLabel === versionIdA) ||
    dataset.versions[0];
  const verB =
    dataset.versions.find((v) => v.versionId === versionIdB || v.versionLabel === versionIdB) ||
    dataset.versions[dataset.versions.length - 1];

  if (!verA || !verB) {
    throw new Error('Both baseline and target versions must exist in dataset lineage.');
  }

  const colsA = new Map((verA.schema || []).map((c) => [c.name, c]));
  const colsB = new Map((verB.schema || []).map((c) => [c.name, c]));

  const addedColumns = [];
  const removedColumns = [];
  const typeChangedColumns = [];

  for (const [name, colB] of colsB.entries()) {
    if (!colsA.has(name)) addedColumns.push(name);
    else if (colsA.get(name).type !== colB.type) {
      typeChangedColumns.push({ field: name, from: colsA.get(name).type, to: colB.type });
    }
  }
  for (const name of colsA.keys()) {
    if (!colsB.has(name)) removedColumns.push(name);
  }

  const rowsA = verA.rows || [];
  const rowsB = verB.rows || [];
  const keyFields = dataset.uniqueKeyFields?.length
    ? dataset.uniqueKeyFields
    : [verB.schema?.[0]?.name || 'id'];

  const keysA = new Set(rowsA.map((r) => buildCompositeKey(r, keyFields)));
  const keysB = new Set(rowsB.map((r) => buildCompositeKey(r, keyFields)));
  const addedKeys = [...keysB].filter((k) => !keysA.has(k));
  const removedKeys = [...keysA].filter((k) => !keysB.has(k));

  const rowCountA = rowsA.length;
  const rowCountB = rowsB.length;
  const rowCountDelta = rowCountB - rowCountA;
  const rowCountDeltaPct =
    rowCountA > 0 ? Number(((rowCountDelta / rowCountA) * 100).toFixed(2)) : rowCountB > 0 ? 100 : 0;

  const missingCountOf = (rows, schema) => {
    const reqFields = (schema || []).filter((c) => c.required).map((c) => c.name);
    if (rows.length === 0 || reqFields.length === 0) return 0;
    let missing = 0;
    for (const r of rows) {
      for (const f of reqFields) {
        if (isMissingValue(r[f])) missing += 1;
      }
    }
    return Number(((missing / (rows.length * reqFields.length)) * 100).toFixed(2));
  };

  const missingPctA = missingCountOf(rowsA, verA.schema);
  const missingPctB = missingCountOf(rowsB, verB.schema);
  const missingnessDeltaPct = Number((missingPctB - missingPctA).toFixed(2));

  const geoField = dataset.geoField || 'state_code';
  const geoA = buildGeoDistribution(rowsA, geoField);
  const geoB = buildGeoDistribution(rowsB, geoField);
  const allGeoCodes = new Set([...Object.keys(geoA.shares), ...Object.keys(geoB.shares)]);
  const geoShareShifts = [...allGeoCodes]
    .sort()
    .map((code) => {
      const shareA = geoA.shares[code] || 0;
      const shareB = geoB.shares[code] || 0;
      return {
        geoCode: code,
        baselineSharePct: shareA,
        targetSharePct: shareB,
        deltaPct: Number((shareB - shareA).toFixed(2)),
      };
    });
  const maxGeoShiftPct = geoShareShifts.reduce(
    (max, item) => Math.max(max, Math.abs(item.deltaPct)),
    0
  );

  const schemaChanged =
    addedColumns.length > 0 || removedColumns.length > 0 || typeChangedColumns.length > 0;

  return {
    datasetId: dataset.id,
    datasetTitle: dataset.title,
    baseline: {
      versionId: verA.versionId,
      versionLabel: verA.versionLabel,
      publishedAt: verA.publishedAt,
      retrievedAt: verA.retrievedAt,
      licence: verA.licence || dataset.licence || 'Unknown',
      sourceUrl: verA.sourceUrl || dataset.sourceUrl,
      rowCount: rowCountA,
      missingPct: missingPctA,
      contentChecksum: verA.contentChecksum,
      metadataChecksum: verA.metadataChecksum,
      integrityValid: verifyVersionIntegrity(verA).valid,
    },
    target: {
      versionId: verB.versionId,
      versionLabel: verB.versionLabel,
      publishedAt: verB.publishedAt,
      retrievedAt: verB.retrievedAt,
      licence: verB.licence || dataset.licence || 'Unknown',
      sourceUrl: verB.sourceUrl || dataset.sourceUrl,
      rowCount: rowCountB,
      missingPct: missingPctB,
      contentChecksum: verB.contentChecksum,
      metadataChecksum: verB.metadataChecksum,
      integrityValid: verifyVersionIntegrity(verB).valid,
    },
    checksumChanged: verA.contentChecksum !== verB.contentChecksum,
    licenceChanged: (verA.licence || 'Unknown') !== (verB.licence || 'Unknown'),
    schemaDiff: {
      changed: schemaChanged,
      addedColumns,
      removedColumns,
      typeChangedColumns,
    },
    rowCountDelta,
    rowCountDeltaPct,
    missingnessDeltaPct,
    addedKeys,
    removedKeys,
    geoShareShifts,
    maxGeoShiftPct,
    nonModificationNotice: NON_MODIFICATION_NOTICE.body,
  };
}

function makeSafeFinding(finding) {
  const safeClassification =
    finding.classification === FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR
      ? FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR
      : FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY;

  const isAnomaly = safeClassification === FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY;

  return {
    id: finding.id,
    ruleId: finding.ruleId,
    ruleCategory: finding.ruleCategory,
    ruleName: sanitizePlainText(finding.ruleName, { max: 140 }),
    ruleExplanation: enforceNeutralLanguage(finding.ruleExplanation),
    classification: safeClassification,
    classificationLabel: isAnomaly
      ? 'Statistical Anomaly (Requires Verification)'
      : 'Confirmed Source Error (Rule Violation)',
    severity: finding.severity || FINDING_SEVERITIES.MEDIUM,
    affectedField: finding.affectedField || '*',
    affectedKeys: Array.isArray(finding.affectedKeys) ? [...finding.affectedKeys] : [],
    affectedRowCount: Number(finding.affectedRowCount || 0),
    threshold: finding.threshold,
    observedValue: finding.observedValue,
    fraudOrMisconductImplied: false,
    investigationNote: isAnomaly
      ? 'Automated outlier/drift detection only. Never inferred as fraud or misconduct; confirm with publishing custodian.'
      : 'Deterministic schema, uniqueness, or domain range violation observed in source snapshot.',
  };
}

/**
 * Runs deterministic, reproducible validation checks on a specific immutable version.
 * Never mutates dataset or version rows, and strictly separates statistical anomalies
 * from confirmed source errors.
 */
export function runValidationChecks(
  dataset,
  targetVersionId = null,
  rawRuleConfig = {},
  baselineVersionId = null
) {
  if (!dataset || !Array.isArray(dataset.versions) || dataset.versions.length === 0) {
    throw new Error('Dataset with at least one version is required for validation.');
  }

  const ruleConfig = normalizeRuleConfig(rawRuleConfig);
  const targetVersion =
    dataset.versions.find(
      (v) => v.versionId === (targetVersionId || dataset.currentVersionId) || v.versionLabel === targetVersionId
    ) || dataset.versions[dataset.versions.length - 1];

  const baselineVersion = baselineVersionId
    ? dataset.versions.find((v) => v.versionId === baselineVersionId || v.versionLabel === baselineVersionId)
    : dataset.versions.find((v) => v.versionId === targetVersion.parentVersionId) || null;

  const integrity = verifyVersionIntegrity(targetVersion);
  const rows = targetVersion.rows || [];
  const schema = targetVersion.schema || dataset.schema || [];
  const keyFields = dataset.uniqueKeyFields?.length
    ? dataset.uniqueKeyFields
    : [schema[0]?.name || 'id'];

  const findings = [];
  const ruleOutcomes = [];

  // 1. Missingness checks per required schema field
  let missingFailures = 0;
  for (const col of schema) {
    if (!col.required) continue;
    const missingKeys = [];
    rows.forEach((row, index) => {
      if (isMissingValue(row?.[col.name])) {
        missingKeys.push(`${buildCompositeKey(row, keyFields)}#row${index + 1}`);
      }
    });
    const ratio = rows.length > 0 ? Number((missingKeys.length / rows.length).toFixed(4)) : 0;
    if (missingKeys.length > 0 && ratio > ruleConfig.maxMissingRatio) {
      missingFailures += 1;
      findings.push(
        makeSafeFinding({
          id: computeStableId('fnd', `${targetVersion.versionId}|missing|${col.name}`),
          ruleId: 'DQ-MISS-001',
          ruleCategory: RULE_CATEGORIES.MISSINGNESS,
          ruleName: `Mandatory Field Missingness (${col.name})`,
          ruleExplanation: `Field "${col.name}" is marked required in schema. Missing ratio ${(ratio * 100).toFixed(1)}% (${missingKeys.length}/${rows.length} rows) exceeds configured threshold ${(ruleConfig.maxMissingRatio * 100).toFixed(1)}%.`,
          classification: FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR,
          severity: ratio >= 0.25 ? FINDING_SEVERITIES.HIGH : FINDING_SEVERITIES.MEDIUM,
          affectedField: col.name,
          affectedKeys: missingKeys.slice(0, 20),
          affectedRowCount: missingKeys.length,
          threshold: `<= ${(ruleConfig.maxMissingRatio * 100).toFixed(1)}% missing`,
          observedValue: `${(ratio * 100).toFixed(1)}% (${missingKeys.length} rows)`,
        })
      );
    }
  }
  ruleOutcomes.push({
    ruleCategory: RULE_CATEGORIES.MISSINGNESS,
    label: 'Missingness Check',
    status: missingFailures === 0 ? 'pass' : 'fail',
    issueCount: missingFailures,
    ruleSummary: `Required fields must not exceed ${(ruleConfig.maxMissingRatio * 100).toFixed(1)}% null/blank rate.`,
  });

  // 2. Duplicate key check
  let duplicateCount = 0;
  if (ruleConfig.checkDuplicateKeys) {
    const keyCounts = new Map();
    rows.forEach((row) => {
      const key = buildCompositeKey(row, keyFields);
      keyCounts.set(key, (keyCounts.get(key) || 0) + 1);
    });
    const duplicates = [...keyCounts.entries()]
      .filter(([, count]) => count > 1)
      .map(([key, count]) => `${key} (x${count})`);

    if (duplicates.length > 0) {
      duplicateCount = duplicates.length;
      findings.push(
        makeSafeFinding({
          id: computeStableId('fnd', `${targetVersion.versionId}|dup|${keyFields.join(',')}`),
          ruleId: 'DQ-DUP-001',
          ruleCategory: RULE_CATEGORIES.DUPLICATE_KEYS,
          ruleName: `Duplicate Key Check (${keyFields.join(' + ')})`,
          ruleExplanation: `Primary/composite key [${keyFields.join(', ')}] must uniquely identify every record. Found ${duplicates.length} repeated key(s).`,
          classification: FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR,
          severity: FINDING_SEVERITIES.HIGH,
          affectedField: keyFields.join('+'),
          affectedKeys: duplicates.slice(0, 20),
          affectedRowCount: duplicates.length,
          threshold: '0 duplicate keys',
          observedValue: `${duplicates.length} duplicate key group(s)`,
        })
      );
    }
  }
  ruleOutcomes.push({
    ruleCategory: RULE_CATEGORIES.DUPLICATE_KEYS,
    label: 'Duplicate Keys Check',
    status: !ruleConfig.checkDuplicateKeys ? 'skipped' : duplicateCount === 0 ? 'pass' : 'fail',
    issueCount: duplicateCount,
    ruleSummary: `Composite key [${keyFields.join(', ')}] must appear at most once per snapshot.`,
  });

  // 3. Invalid ranges, enums, dates & geographic codes
  let rangeFailures = 0;
  if (ruleConfig.checkInvalidRanges) {
    for (const col of schema) {
      const invalidKeys = [];
      const sampleBadValues = [];
      rows.forEach((row, index) => {
        const val = row?.[col.name];
        if (isMissingValue(val)) return;
        let failed = false;
        if (col.type === 'number') {
          const num = Number(val);
          if (!Number.isFinite(num)) failed = true;
          if (typeof col.min === 'number' && num < col.min) failed = true;
          if (typeof col.max === 'number' && num > col.max) failed = true;
        } else if (col.type === 'date') {
          if (!isValidIsoDate(String(val))) failed = true;
          if (col.minDate && String(val) < col.minDate) failed = true;
          if (col.maxDate && String(val) > col.maxDate) failed = true;
        }
        if (col.pattern) {
          const re = new RegExp(col.pattern);
          if (!re.test(String(val))) failed = true;
        }
        if (Array.isArray(col.enum) && !col.enum.includes(String(val))) {
          failed = true;
        }
        if (failed) {
          invalidKeys.push(`${buildCompositeKey(row, keyFields)}#row${index + 1}`);
          if (sampleBadValues.length < 5) sampleBadValues.push(String(val));
        }
      });

      if (invalidKeys.length > 0) {
        rangeFailures += 1;
        const ruleKind = col.geoCode ? 'Geographic Code Format' : 'Value Range / Schema Domain';
        const boundsDesc = [
          typeof col.min === 'number' ? `min ${col.min}` : null,
          typeof col.max === 'number' ? `max ${col.max}` : null,
          col.pattern ? `pattern ${col.pattern}` : null,
          Array.isArray(col.enum) ? `enum [${col.enum.join(', ')}]` : null,
          col.minDate || col.maxDate ? `date ${col.minDate || '*'}..${col.maxDate || '*'}` : null,
        ]
          .filter(Boolean)
          .join(', ');
        findings.push(
          makeSafeFinding({
            id: computeStableId('fnd', `${targetVersion.versionId}|range|${col.name}`),
            ruleId: col.geoCode ? 'DQ-GEO-001' : 'DQ-RNG-001',
            ruleCategory: RULE_CATEGORIES.INVALID_RANGE,
            ruleName: `${ruleKind} (${col.name})`,
            ruleExplanation: `Field "${col.name}" violated declared domain constraint (${boundsDesc}). Observed non-conforming value(s): ${sampleBadValues.join(', ')}.`,
            classification: FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR,
            severity: col.geoCode ? FINDING_SEVERITIES.HIGH : FINDING_SEVERITIES.MEDIUM,
            affectedField: col.name,
            affectedKeys: invalidKeys.slice(0, 20),
            affectedRowCount: invalidKeys.length,
            threshold: boundsDesc || 'Schema domain constraint',
            observedValue: `${invalidKeys.length} row(s): ${sampleBadValues.join(', ')}`,
          })
        );
      }
    }
  }
  ruleOutcomes.push({
    ruleCategory: RULE_CATEGORIES.INVALID_RANGE,
    label: 'Range & Geographic Code Check',
    status: !ruleConfig.checkInvalidRanges ? 'skipped' : rangeFailures === 0 ? 'pass' : 'fail',
    issueCount: rangeFailures,
    ruleSummary: 'Numeric bounds, ISO dates, enums, and LGD geographic regexes must validate against schema.',
  });

  // 4. Cross-version drift (classified as STATISTICAL_ANOMALY unless schema column was dropped/broken)
  let driftCount = 0;
  let comparison = null;
  if (ruleConfig.checkCrossVersionDrift && baselineVersion && baselineVersion.versionId !== targetVersion.versionId) {
    comparison = compareDatasetVersions(dataset, baselineVersion.versionId, targetVersion.versionId);

    if (comparison.schemaDiff.changed) {
      driftCount += 1;
      const parts = [];
      if (comparison.schemaDiff.addedColumns.length) {
        parts.push(`added: ${comparison.schemaDiff.addedColumns.join(', ')}`);
      }
      if (comparison.schemaDiff.removedColumns.length) {
        parts.push(`removed: ${comparison.schemaDiff.removedColumns.join(', ')}`);
      }
      if (comparison.schemaDiff.typeChangedColumns.length) {
        parts.push(
          `type changes: ${comparison.schemaDiff.typeChangedColumns.map((c) => `${c.field}(${c.from}->${c.to})`).join(', ')}`
        );
      }
      const isBreakingSchema =
        comparison.schemaDiff.removedColumns.length > 0 ||
        comparison.schemaDiff.typeChangedColumns.length > 0;
      findings.push(
        makeSafeFinding({
          id: computeStableId('fnd', `${targetVersion.versionId}|drift-schema|${baselineVersion.versionId}`),
          ruleId: 'DQ-DRF-001',
          ruleCategory: RULE_CATEGORIES.CROSS_VERSION_DRIFT,
          ruleName: `Schema Drift vs ${baselineVersion.versionLabel}`,
          ruleExplanation: `Comparing ${targetVersion.versionLabel} against ${baselineVersion.versionLabel} detected schema changes (${parts.join('; ')}).`,
          classification: isBreakingSchema
            ? FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR
            : FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY,
          severity: isBreakingSchema ? FINDING_SEVERITIES.HIGH : FINDING_SEVERITIES.LOW,
          affectedField: '*',
          affectedKeys: [
            ...comparison.schemaDiff.removedColumns,
            ...comparison.schemaDiff.addedColumns,
          ],
          affectedRowCount: rows.length,
          threshold: 'No breaking column removals or type mismatches',
          observedValue: parts.join('; '),
        })
      );
    }

    if (Math.abs(comparison.rowCountDeltaPct) > ruleConfig.maxRowCountDeltaPct) {
      driftCount += 1;
      findings.push(
        makeSafeFinding({
          id: computeStableId('fnd', `${targetVersion.versionId}|drift-rows|${baselineVersion.versionId}`),
          ruleId: 'DQ-DRF-002',
          ruleCategory: RULE_CATEGORIES.CROSS_VERSION_DRIFT,
          ruleName: `Row Volume Drift vs ${baselineVersion.versionLabel}`,
          ruleExplanation: `Row count changed by ${comparison.rowCountDeltaPct > 0 ? '+' : ''}${comparison.rowCountDeltaPct}% (${comparison.baseline.rowCount} -> ${comparison.target.rowCount}), exceeding configured +/-${ruleConfig.maxRowCountDeltaPct}% drift bound.`,
          classification: FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY,
          severity: FINDING_SEVERITIES.MEDIUM,
          affectedField: '*',
          affectedKeys: comparison.addedKeys.slice(0, 10),
          affectedRowCount: Math.abs(comparison.rowCountDelta),
          threshold: `+/-${ruleConfig.maxRowCountDeltaPct}% row delta`,
          observedValue: `${comparison.rowCountDeltaPct}%`,
        })
      );
    }

    if (comparison.missingnessDeltaPct > ruleConfig.maxMissingJumpPct) {
      driftCount += 1;
      findings.push(
        makeSafeFinding({
          id: computeStableId('fnd', `${targetVersion.versionId}|drift-null|${baselineVersion.versionId}`),
          ruleId: 'DQ-DRF-003',
          ruleCategory: RULE_CATEGORIES.CROSS_VERSION_DRIFT,
          ruleName: `Missingness Spike vs ${baselineVersion.versionLabel}`,
          ruleExplanation: `Aggregate required-field missingness rose by +${comparison.missingnessDeltaPct}% (${comparison.baseline.missingPct}% -> ${comparison.target.missingPct}%), exceeding +${ruleConfig.maxMissingJumpPct}% drift limit.`,
          classification: FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY,
          severity: FINDING_SEVERITIES.MEDIUM,
          affectedField: '*',
          affectedKeys: [],
          affectedRowCount: rows.length,
          threshold: `+${ruleConfig.maxMissingJumpPct}% max missingness jump`,
          observedValue: `+${comparison.missingnessDeltaPct}%`,
        })
      );
    }

    if (comparison.maxGeoShiftPct > ruleConfig.maxGeoShareShiftPct) {
      driftCount += 1;
      findings.push(
        makeSafeFinding({
          id: computeStableId('fnd', `${targetVersion.versionId}|drift-geo|${baselineVersion.versionId}`),
          ruleId: 'DQ-DRF-004',
          ruleCategory: RULE_CATEGORIES.CROSS_VERSION_DRIFT,
          ruleName: `Geographic Share Drift vs ${baselineVersion.versionLabel}`,
          ruleExplanation: `Geographic distribution shifted by up to ${comparison.maxGeoShiftPct}% across ${dataset.geoField || 'state_code'}, exceeding +/-${ruleConfig.maxGeoShareShiftPct}% drift limit.`,
          classification: FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY,
          severity: FINDING_SEVERITIES.LOW,
          affectedField: dataset.geoField || 'state_code',
          affectedKeys: comparison.geoShareShifts
            .filter((g) => Math.abs(g.deltaPct) > ruleConfig.maxGeoShareShiftPct)
            .map((g) => `${g.geoCode} (${g.deltaPct}%)`),
          affectedRowCount: rows.length,
          threshold: `+/-${ruleConfig.maxGeoShareShiftPct}% geo share shift`,
          observedValue: `${comparison.maxGeoShiftPct}%`,
        })
      );
    }
  }
  ruleOutcomes.push({
    ruleCategory: RULE_CATEGORIES.CROSS_VERSION_DRIFT,
    label: 'Cross-Version Drift Check',
    status:
      !ruleConfig.checkCrossVersionDrift || !baselineVersion
        ? 'skipped'
        : driftCount === 0
          ? 'pass'
          : 'warn',
    issueCount: driftCount,
    ruleSummary: baselineVersion
      ? `Compares ${targetVersion.versionLabel} against ${baselineVersion.versionLabel} (row delta <= ${ruleConfig.maxRowCountDeltaPct}%, missingness jump <= ${ruleConfig.maxMissingJumpPct}%).`
      : 'Skipped (no baseline predecessor version selected).',
  });

  // 5. Statistical outlier check (robust MAD / Z-score — ALWAYS STATISTICAL_ANOMALY, NEVER fraud/misconduct)
  let outlierCount = 0;
  if (ruleConfig.checkStatisticalOutliers && rows.length >= 4) {
    for (const col of schema) {
      if (col.type !== 'number') continue;
      const numericRows = rows
        .map((r, index) => ({
          key: `${buildCompositeKey(r, keyFields)}#row${index + 1}`,
          val: Number(r?.[col.name]),
        }))
        .filter((entry) => !isMissingValue(entry.val) && Number.isFinite(entry.val))
        .filter(
          (entry) =>
            (typeof col.min !== 'number' || entry.val >= col.min) &&
            (typeof col.max !== 'number' || entry.val <= col.max)
        );
      if (numericRows.length < 4) continue;

      const vals = numericRows.map((x) => x.val);
      const mean = vals.reduce((acc, v) => acc + v, 0) / vals.length;
      const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / vals.length;
      const stdDev = Math.sqrt(variance);
      if (stdDev <= 0) continue;

      // Also check Leave-One-Out mean/std so a single huge outlier doesn't mask itself in small samples
      const outlierEntries = numericRows.filter((entry) => {
        const rest = numericRows.filter((other) => other.key !== entry.key).map((o) => o.val);
        const restMean = rest.reduce((acc, v) => acc + v, 0) / rest.length;
        const restVar = rest.reduce((acc, v) => acc + (v - restMean) ** 2, 0) / rest.length;
        const restStd = Math.sqrt(restVar);
        const z = Math.abs(entry.val - mean) / stdDev;
        const looZ = restStd > 0 ? Math.abs(entry.val - restMean) / restStd : Math.abs(entry.val - restMean);
        return z >= ruleConfig.zScoreOutlierThreshold || looZ >= ruleConfig.zScoreOutlierThreshold * 2;
      });

      if (outlierEntries.length > 0) {
        outlierCount += outlierEntries.length;
        findings.push(
          makeSafeFinding({
            id: computeStableId('fnd', `${targetVersion.versionId}|outlier|${col.name}`),
            ruleId: 'DQ-STAT-001',
            ruleCategory: RULE_CATEGORIES.STATISTICAL_OUTLIER,
            ruleName: `Statistical Variance Outlier (${col.name})`,
            ruleExplanation: `Field "${col.name}" contains ${outlierEntries.length} value(s) exceeding ${ruleConfig.zScoreOutlierThreshold} standard deviations from peer records while still within schema bounds. Requires domain verification; not a confirmed error or misconduct.`,
            classification: FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY,
            severity: FINDING_SEVERITIES.LOW,
            affectedField: col.name,
            affectedKeys: outlierEntries.map((o) => `${o.key}=${o.val}`),
            affectedRowCount: outlierEntries.length,
            threshold: `|z| < ${ruleConfig.zScoreOutlierThreshold}`,
            observedValue: outlierEntries.map((o) => `${o.key}: ${o.val}`).join(', '),
          })
        );
      }
    }
  }
  ruleOutcomes.push({
    ruleCategory: RULE_CATEGORIES.STATISTICAL_OUTLIER,
    label: 'Statistical Outlier Detection',
    status: !ruleConfig.checkStatisticalOutliers ? 'skipped' : outlierCount === 0 ? 'pass' : 'warn',
    issueCount: outlierCount,
    ruleSummary: `Flags numeric values >= ${ruleConfig.zScoreOutlierThreshold} SD as statistical anomalies for neutral review.`,
  });

  const confirmedErrors = findings.filter(
    (f) => f.classification === FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR
  );
  const statisticalAnomalies = findings.filter(
    (f) => f.classification === FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY
  );

  const deduction = confirmedErrors.length * 18 + statisticalAnomalies.length * 6;
  const qualityScore = Math.max(0, Math.min(100, 100 - deduction));

  const reproducibilitySignature = sha256HexSync(
    canonicalStableStringify({
      datasetId: dataset.id,
      versionId: targetVersion.versionId,
      contentChecksum: targetVersion.contentChecksum,
      baselineVersionId: baselineVersion?.versionId || null,
      ruleConfig,
    })
  );

  return {
    reportId: `dqrep-${reproducibilitySignature.slice(0, 12)}`,
    reproducibilityToken: reproducibilitySignature,
    ruleSetVersion: ruleConfig.ruleSetVersion,
    datasetProvenance: {
      datasetId: dataset.id,
      title: dataset.title,
      owner: dataset.owner,
      publishingAuthority: dataset.publishingAuthority,
      authorityPortalUrl: dataset.authorityPortalUrl,
      sourceUrl: targetVersion.sourceUrl || dataset.sourceUrl,
      publicationFrequency: dataset.publicationFrequency,
      licence: targetVersion.licence || dataset.licence || 'Unknown',
      versionId: targetVersion.versionId,
      versionLabel: targetVersion.versionLabel,
      publishedAt: targetVersion.publishedAt,
      retrievedAt: targetVersion.retrievedAt,
      contentChecksum: targetVersion.contentChecksum,
      metadataChecksum: targetVersion.metadataChecksum,
      integrityValid: integrity.valid,
    },
    baselineVersionId: baselineVersion?.versionId || null,
    ruleConfig,
    summary: {
      totalRows: rows.length,
      qualityScore,
      totalFindings: findings.length,
      confirmedErrorCount: confirmedErrors.length,
      statisticalAnomalyCount: statisticalAnomalies.length,
      integrityValid: integrity.valid,
    },
    ruleOutcomes,
    confirmedErrors,
    statisticalAnomalies,
    findings,
    comparison,
    derivedMetricNotice: NON_MODIFICATION_NOTICE.body,
    anomalyPolicyNotice: NON_MODIFICATION_NOTICE.anomalyPolicy,
  };
}

/**
 * Validates and normalizes correction-request preparation payloads.
 */
export function validateCorrectionPreparation(input = {}, datasets = SEED_DATASETS) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Correction preparation payload must be an object.'] };
  }
  if (hasForbiddenDataQualityPII(input)) {
    return {
      ok: false,
      errors: [
        'Personal data detected (Aadhaar, PAN, phone, email, IFSC, bank digits, or token). Remove personal identifiers before preparing a public correction request.',
      ],
    };
  }

  const dataset = datasets.find((d) => d.id === input.datasetId) || null;
  if (!dataset) {
    errors.push('Select a registered dataset.');
  }

  const version = dataset
    ? dataset.versions.find((v) => v.versionId === input.versionId || v.versionLabel === input.versionId) ||
      dataset.versions[dataset.versions.length - 1]
    : null;

  const issueCategory = String(input.issueCategory || 'missing_mandatory_fields').trim();
  if (!VALID_ISSUE_CATEGORIES.has(issueCategory)) {
    errors.push('Select a valid correction issue category.');
  }

  const summary = enforceNeutralLanguage(String(input.summary || '').trim());
  if (summary.length < 15) {
    errors.push('Provide a clear, objective description of the observed issue (at least 15 characters).');
  }

  const proposedCorrectionNote = enforceNeutralLanguage(String(input.proposedCorrectionNote || '').trim());
  if (proposedCorrectionNote.length < 10) {
    errors.push('Provide a proposed correction note addressed to the publishing authority (at least 10 characters).');
  }

  const affectedField = sanitizePlainText(String(input.affectedField || '*').trim(), { max: 80 }) || '*';
  const affectedKeys = Array.isArray(input.affectedKeys)
    ? input.affectedKeys.map((k) => sanitizePlainText(String(k).trim(), { max: 80 })).filter(Boolean)
    : String(input.affectedKeys || '')
        .split(',')
        .map((k) => sanitizePlainText(k.trim(), { max: 80 }))
        .filter(Boolean);

  const classification =
    input.classification === FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY
      ? FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY
      : FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR;

  if (errors.length > 0 || !dataset || !version) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    normalized: {
      datasetId: dataset.id,
      datasetTitle: dataset.title,
      versionId: version.versionId,
      versionLabel: version.versionLabel,
      targetChecksum: version.contentChecksum,
      retrievedAt: version.retrievedAt,
      licence: version.licence || dataset.licence || 'Unknown',
      sourceUrl: version.sourceUrl || dataset.sourceUrl,
      publishingAuthority: dataset.publishingAuthority || dataset.owner,
      authorityPortalUrl: dataset.authorityPortalUrl || dataset.sourceUrl,
      issueCategory,
      affectedField,
      affectedKeys,
      classification,
      summary,
      proposedCorrectionNote,
    },
  };
}

/**
 * Builds an editable, neutral correction-request letter addressed to the publishing authority.
 */
export function buildCorrectionAuthorityNotice(prepared, validationReport = null) {
  if (!prepared) return '';
  const confirmedLines = (validationReport?.confirmedErrors || []).map(
    (f) => `- [${f.ruleId}] ${f.ruleName}: ${f.ruleExplanation} (Keys: ${f.affectedKeys.join(', ') || 'See summary'})`
  );
  const anomalyLines = (validationReport?.statisticalAnomalies || []).map(
    (f) => `- [${f.ruleId}] ${f.ruleName} (Statistical Anomaly — for verification only): ${f.ruleExplanation}`
  );

  return [
    `To: The Open Data Custodian / Publishing Authority — ${prepared.publishingAuthority}`,
    `Portal Reference: ${prepared.authorityPortalUrl}`,
    `Subject: Public Dataset Quality Observation & Correction Request — ${prepared.datasetTitle} (${prepared.versionLabel})`,
    '',
    '1. Dataset Provenance & Immutable Snapshot Reference',
    `- Dataset ID: ${prepared.datasetId}`,
    `- Version: ${prepared.versionLabel} (${prepared.versionId})`,
    `- Source URL: ${prepared.sourceUrl}`,
    `- Retrieval Date: ${prepared.retrievedAt}`,
    `- Licence: ${prepared.licence}`,
    `- SHA-256 Content Checksum: ${prepared.targetChecksum}`,
    '',
    '2. Observed Issue Summary (Objective Analytical Record)',
    `- Category: ${prepared.issueCategory}`,
    `- Affected Field: ${prepared.affectedField}`,
    `- Affected Record Keys: ${prepared.affectedKeys?.length ? prepared.affectedKeys.join(', ') : 'Specified in findings below'}`,
    `- Summary: ${prepared.summary}`,
    '',
    '3. Proposed Correction Request for Authority Review',
    `- Requested Action: ${prepared.proposedCorrectionNote}`,
    '',
    ...(confirmedLines.length
      ? ['4. Reproducible Rule Findings (Confirmed Source Errors)', ...confirmedLines, '']
      : []),
    ...(anomalyLines.length
      ? ['5. Statistical Anomalies (Neutral Verification Flags — Not Misconduct Claims)', ...anomalyLines, '']
      : []),
    `Note: ${NON_MODIFICATION_NOTICE.body}`,
  ].join('\n');
}

/**
 * Exports downloadable Validation Report in JSON, Markdown, or CSV format.
 */
export function exportValidationReport(report, format = 'json', asOfDate = DEFAULT_REFERENCE_DATE) {
  if (!report) throw new Error('Validation report is required for export.');
  const prov = report.datasetProvenance;
  const safeId = prov.datasetId.replace(/[^a-zA-Z0-9_-]/g, '-');

  if (format === 'csv') {
    const header = [
      'ruleId',
      'classification',
      'severity',
      'ruleName',
      'affectedField',
      'threshold',
      'observedValue',
      'affectedKeys',
      'ruleExplanation',
    ].join(',');
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = (report.findings || []).map((f) =>
      [
        f.ruleId,
        f.classification,
        f.severity,
        f.ruleName,
        f.affectedField,
        f.threshold,
        f.observedValue,
        (f.affectedKeys || []).join('; '),
        f.ruleExplanation,
      ]
        .map(escapeCsv)
        .join(',')
    );
    return {
      filename: `validation-report-${safeId}-${asOfDate}.csv`,
      mimeType: 'text/csv',
      content: [header, ...rows].join('\n'),
    };
  }

  if (format === 'md' || format === 'markdown') {
    const lines = [
      `# Public Civic Data Quality Validation Report — ${prov.title}`,
      '',
      `- **Report ID:** \`${report.reportId}\``,
      `- **Reproducibility Token:** \`${report.reproducibilityToken}\``,
      `- **Rule Set Version:** \`${report.ruleSetVersion}\``,
      `- **Dataset Owner:** ${prov.owner}`,
      `- **Source URL:** ${prov.sourceUrl}`,
      `- **Version:** ${prov.versionLabel} (\`${prov.versionId}\`)`,
      `- **Retrieval Date:** ${prov.retrievedAt}`,
      `- **Licence:** ${prov.licence}`,
      `- **SHA-256 Content Checksum:** \`${prov.contentChecksum}\``,
      `- **Quality Score:** ${report.summary.qualityScore}/100 (Derived analytical metric)`,
      '',
      '## Confirmed Source Errors',
      ...(report.confirmedErrors.length
        ? report.confirmedErrors.map(
            (f) => `- **[${f.ruleId}] ${f.ruleName}** (${f.severity}): ${f.ruleExplanation}`
          )
        : ['- None detected under current rule configuration.']),
      '',
      '## Statistical Anomalies (Require Verification; Never Labelled Fraud/Misconduct)',
      ...(report.statisticalAnomalies.length
        ? report.statisticalAnomalies.map(
            (f) => `- **[${f.ruleId}] ${f.ruleName}** (${f.severity}): ${f.ruleExplanation}`
          )
        : ['- None detected under current rule configuration.']),
      '',
      `> **Notice:** ${NON_MODIFICATION_NOTICE.body}`,
    ];
    return {
      filename: `validation-report-${safeId}-${asOfDate}.md`,
      mimeType: 'text/markdown',
      content: lines.join('\n'),
    };
  }

  return {
    filename: `validation-report-${safeId}-${asOfDate}.json`,
    mimeType: 'application/json',
    content: JSON.stringify(
      {
        schemaVersion: SCHEMA_VERSION,
        exportedAt: asOfDate,
        ...report,
      },
      null,
      2
    ),
  };
}

/**
 * Exports a complete Correction Evidence Bundle addressed to the publishing authority.
 */
export function exportCorrectionEvidenceBundle({
  prepared,
  validationReport,
  versionComparison = null,
  format = 'json',
  asOfDate = DEFAULT_REFERENCE_DATE,
}) {
  if (!prepared || !validationReport) {
    throw new Error('Prepared correction details and validation report are required.');
  }
  const safeId = prepared.datasetId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const authorityNotice = buildCorrectionAuthorityNotice(prepared, validationReport);

  const bundle = {
    schemaVersion: SCHEMA_VERSION,
    bundleType: 'civic-data-correction-evidence-bundle',
    exportedAt: asOfDate,
    officialSubmissionStatus: 'PREPARED_NOT_SUBMITTED_TO_AUTHORITY',
    nonModificationNotice: NON_MODIFICATION_NOTICE.body,
    anomalyPolicy: NON_MODIFICATION_NOTICE.anomalyPolicy,
    addressedTo: {
      publishingAuthority: prepared.publishingAuthority,
      authorityPortalUrl: prepared.authorityPortalUrl,
    },
    datasetProvenance: validationReport.datasetProvenance,
    correctionRequest: {
      issueCategory: prepared.issueCategory,
      affectedField: prepared.affectedField,
      affectedKeys: prepared.affectedKeys,
      classification: prepared.classification,
      summary: prepared.summary,
      proposedCorrectionNote: prepared.proposedCorrectionNote,
    },
    reproducibleValidation: {
      reportId: validationReport.reportId,
      reproducibilityToken: validationReport.reproducibilityToken,
      ruleSetVersion: validationReport.ruleSetVersion,
      ruleConfig: validationReport.ruleConfig,
      confirmedErrors: validationReport.confirmedErrors,
      statisticalAnomalies: validationReport.statisticalAnomalies,
    },
    versionComparison,
    authorityNoticeText: authorityNotice,
  };

  if (format === 'md' || format === 'markdown') {
    const md = [
      '# Correction Evidence Bundle',
      '',
      authorityNotice,
      '',
      ...(versionComparison
        ? [
            '## Version Lineage Comparison',
            `- Baseline: ${versionComparison.baseline.versionLabel} (Checksum: \`${versionComparison.baseline.contentChecksum}\`)`,
            `- Target: ${versionComparison.target.versionLabel} (Checksum: \`${versionComparison.target.contentChecksum}\`)`,
            `- Row Delta: ${versionComparison.rowCountDelta} (${versionComparison.rowCountDeltaPct}%)`,
            `- Missingness Delta: ${versionComparison.missingnessDeltaPct}%`,
            '',
          ]
        : []),
      `> **Reproducibility Token:** \`${validationReport.reproducibilityToken}\``,
    ].join('\n');
    return {
      filename: `correction-evidence-bundle-${safeId}-${asOfDate}.md`,
      mimeType: 'text/markdown',
      content: md,
    };
  }

  return {
    filename: `correction-evidence-bundle-${safeId}-${asOfDate}.json`,
    mimeType: 'application/json',
    content: JSON.stringify(bundle, null, 2),
  };
}

/**
 * Searches and filters datasets for public portal browsing.
 */
export function searchAndFilterDatasets(
  datasets = SEED_DATASETS,
  { query = '', licence = 'all', frequency = 'all', reviewStatus = 'all', sortBy = 'retrieved_desc' } = {}
) {
  const q = String(query || '').trim().toLowerCase();
  const filtered = (Array.isArray(datasets) ? datasets : []).filter((ds) => {
    if (licence !== 'all' && (ds.licence || 'Unknown') !== licence) return false;
    if (frequency !== 'all' && ds.publicationFrequency !== frequency) return false;
    if (reviewStatus !== 'all' && ds.reviewStatus !== reviewStatus) return false;
    if (!q) return true;
    const hay = [
      ds.title,
      ds.owner,
      ds.publishingAuthority,
      ds.sourceUrl,
      ds.domainTag,
      ds.jurisdiction,
      ds.licence,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const sorted = [...filtered];
  if (sortBy === 'title_asc') {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortBy === 'versions_desc') {
    sorted.sort((a, b) => (b.versions?.length || 0) - (a.versions?.length || 0));
  } else {
    sorted.sort((a, b) => String(b.retrievedAt || '').localeCompare(String(a.retrievedAt || '')));
  }
  return sorted;
}

/**
 * Public-safe projection of correction requests (never exposes private drafts or PII).
 */
export function projectPublicCorrectionRequests(requests = SEED_CORRECTION_REQUESTS) {
  return (Array.isArray(requests) ? requests : []).map((req) => ({
    id: req.id,
    datasetId: req.datasetId,
    versionId: req.versionId,
    targetChecksum: req.targetChecksum || '',
    publishingAuthority: sanitizePlainText(req.publishingAuthority || ''),
    authorityPortalUrl: req.authorityPortalUrl || '',
    issueCategory: req.issueCategory,
    affectedField: sanitizePlainText(req.affectedField || '*'),
    affectedKeys: Array.isArray(req.affectedKeys) ? [...req.affectedKeys] : [],
    classification:
      req.classification === FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY
        ? FINDING_CLASSIFICATIONS.STATISTICAL_ANOMALY
        : FINDING_CLASSIFICATIONS.CONFIRMED_SOURCE_ERROR,
    status: VALID_CORRECTION_STATUSES.has(req.status)
      ? req.status
      : CORRECTION_REQUEST_STATUSES.SUBMITTED,
    summary: enforceNeutralLanguage(req.summary || ''),
    proposedCorrectionNote: enforceNeutralLanguage(req.proposedCorrectionNote || ''),
    submittedAt: req.submittedAt || '',
    updatedAt: req.updatedAt || '',
    statusNote: enforceNeutralLanguage(req.statusNote || ''),
  }));
}

/**
 * Governance engine with RBAC enforcement and hash-chained audit logging.
 */
export function createDataQualityGovernanceEngine({
  initialDatasets = SEED_DATASETS,
  initialCorrections = SEED_CORRECTION_REQUESTS,
  enforceClientPermission = false,
} = {}) {
  const datasets = initialDatasets.map((d) => ({ ...d, versions: [...d.versions] }));
  const corrections = initialCorrections.map((c) => ({ ...c }));
  const auditLog = [];

  function appendAudit(actor, action, targetKind, targetId, fromStatus, toStatus, reason) {
    const prevHash = auditLog.length > 0 ? auditLog[auditLog.length - 1].entryHash : 'GENESIS';
    const record = {
      id: `dqa-${auditLog.length + 1}`,
      timestamp: new Date().toISOString(),
      actorRole: actor?.role || 'system',
      action,
      targetKind,
      targetId,
      fromStatus,
      toStatus,
      reason: minimizeForExternal(sanitizePlainText(reason || '', { max: 300 })),
      prevHash,
    };
    const entryHash = sha256HexSync(canonicalStableStringify(record));
    const sealed = { ...record, entryHash };
    auditLog.push(sealed);
    return sealed;
  }

  function assertReviewer(actor) {
    if (enforceClientPermission) {
      requirePermission('dataQualityPortal.review');
    }
    const role = String(actor?.role || '').trim().toLowerCase();
    if (!ALLOWED_MODERATION_ROLES.has(role)) {
      const err = new Error('Reviewer or admin permission required.');
      err.code = 'UNAUTHORIZED_ACCESS';
      throw err;
    }
  }

  function assertAuditReader(actor) {
    if (enforceClientPermission) {
      requirePermission('dataQualityPortal.audit');
    }
    const role = String(actor?.role || '').trim().toLowerCase();
    if (!ALLOWED_MODERATION_ROLES.has(role)) {
      const err = new Error('Admin or reviewer audit permission required.');
      err.code = 'UNAUTHORIZED_ACCESS';
      throw err;
    }
  }

  return {
    getReviewQueue(actor) {
      assertReviewer(actor);
      return {
        datasets: datasets.map((d) => ({
          id: d.id,
          title: d.title,
          owner: d.owner,
          reviewStatus: d.reviewStatus,
          currentVersionId: d.currentVersionId,
        })),
        corrections: projectPublicCorrectionRequests(corrections),
      };
    },
    getAuditLog(actor) {
      assertAuditReader(actor);
      return [...auditLog];
    },
    moderateItem(actor, { targetKind, targetId, decision, reason }) {
      assertReviewer(actor);
      const cleanReason = enforceNeutralLanguage(String(reason || '').trim());
      if (cleanReason.length < 5) {
        const err = new Error('A neutral moderation reason (at least 5 characters) is required.');
        err.code = 'VALIDATION_ERROR';
        throw err;
      }

      if (targetKind === 'dataset') {
        const ds = datasets.find((d) => d.id === targetId);
        if (!ds) throw new Error(`Dataset ${targetId} not found.`);
        if (!VALID_REVIEW_STATES.has(decision)) {
          throw new Error(`Invalid dataset review state: ${decision}`);
        }
        if (decision === SOURCE_REVIEW_STATES.APPROVED && (!ds.licence || ds.licence === 'Unknown')) {
          const err = new Error('Cannot approve dataset record with Unknown licence without override.');
          err.code = 'CONFLICT';
          throw err;
        }
        const prev = ds.reviewStatus;
        ds.reviewStatus = decision;
        const entry = appendAudit(actor, 'MODERATE_DATASET', 'dataset', ds.id, prev, decision, cleanReason);
        return { item: ds, audit: entry };
      }

      const corr = corrections.find((c) => c.id === targetId);
      if (!corr) throw new Error(`Correction request ${targetId} not found.`);
      if (!VALID_CORRECTION_STATUSES.has(decision)) {
        throw new Error(`Invalid correction status: ${decision}`);
      }
      const prev = corr.status;
      corr.status = decision;
      corr.statusNote = cleanReason;
      corr.updatedAt = new Date().toISOString();
      const entry = appendAudit(
        actor,
        'MODERATE_CORRECTION_REQUEST',
        'correction_request',
        corr.id,
        prev,
        decision,
        cleanReason
      );
      return { item: corr, audit: entry };
    },
    appealModeration(actor, { targetKind = 'dataset', targetId, reason }) {
      if (!actor || (!actor.id && !actor.ref)) {
        const err = new Error('Signed-in actor is required to submit an appeal.');
        err.code = 'UNAUTHORIZED_ACCESS';
        throw err;
      }
      const cleanReason = enforceNeutralLanguage(String(reason || '').trim());
      if (cleanReason.length < 5) {
        const err = new Error('A neutral appeal reason (at least 5 characters) is required.');
        err.code = 'VALIDATION_ERROR';
        throw err;
      }
      if (targetKind === 'correction_request') {
        const corr = corrections.find((c) => c.id === targetId);
        if (!corr) {
          const err = new Error(`Correction request ${targetId} not found.`);
          err.code = 'NOT_FOUND';
          throw err;
        }
        if (corr.status !== CORRECTION_REQUEST_STATUSES.REJECTED) {
          const err = new Error('Only rejected correction requests can be appealed.');
          err.code = 'INVALID_STATE_TRANSITION';
          throw err;
        }
        const prev = corr.status;
        corr.status = CORRECTION_REQUEST_STATUSES.APPEALED;
        corr.statusNote = cleanReason;
        corr.updatedAt = new Date().toISOString();
        const audit = appendAudit(actor, 'APPEAL_CORRECTION', 'correction_request', corr.id, prev, corr.status, cleanReason);
        return { item: corr, audit };
      }
      const ds = datasets.find((d) => d.id === targetId);
      if (!ds) {
        const err = new Error(`Dataset ${targetId} not found.`);
        err.code = 'NOT_FOUND';
        throw err;
      }
      if (![SOURCE_REVIEW_STATES.REJECTED, SOURCE_REVIEW_STATES.NEEDS_CORRECTION].includes(ds.reviewStatus)) {
        const err = new Error('Only rejected or needs_correction datasets can be appealed.');
        err.code = 'INVALID_STATE_TRANSITION';
        throw err;
      }
      const prev = ds.reviewStatus;
      ds.reviewStatus = SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
      const audit = appendAudit(actor, 'APPEAL_DATASET', 'dataset', ds.id, prev, ds.reviewStatus, cleanReason);
      return { item: ds, audit };
    },
  };
}

/**
 * Safely migrates legacy v0 workspace snapshots to v1 non-destructively.
 */
export function migrateDataQualityPortalState(rawState) {
  if (!rawState || typeof rawState !== 'object') {
    return {
      schemaVersion: SCHEMA_VERSION,
      actorId: null,
      consentGranted: false,
      selectedDatasetId: SEED_DATASETS[0].id,
      ruleConfig: { ...DEFAULT_RULE_CONFIG },
      correctionDraft: {
        datasetId: SEED_DATASETS[0].id,
        versionId: SEED_DATASETS[0].currentVersionId,
        issueCategory: 'inconsistent_geo_codes',
        affectedField: 'state_code',
        affectedKeysText: '',
        summary: '',
        proposedCorrectionNote: '',
      },
      summaryDraft: '',
      reviewedByUser: false,
      updatedAt: null,
    };
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    actorId: rawState.actorId || null,
    consentGranted: Boolean(rawState.consentGranted),
    selectedDatasetId: sanitizePlainText(String(rawState.selectedDatasetId || SEED_DATASETS[0].id), { max: 80 }),
    ruleConfig: normalizeRuleConfig(rawState.ruleConfig || {}),
    correctionDraft: {
      datasetId: sanitizePlainText(String(rawState.correctionDraft?.datasetId || SEED_DATASETS[0].id), { max: 80 }),
      versionId: sanitizePlainText(String(rawState.correctionDraft?.versionId || ''), { max: 120 }),
      issueCategory: VALID_ISSUE_CATEGORIES.has(rawState.correctionDraft?.issueCategory)
        ? rawState.correctionDraft.issueCategory
        : 'inconsistent_geo_codes',
      affectedField: sanitizePlainText(String(rawState.correctionDraft?.affectedField || 'state_code'), { max: 80 }),
      affectedKeysText: sanitizePlainText(String(rawState.correctionDraft?.affectedKeysText || ''), { max: 400 }),
      summary: sanitizePlainText(String(rawState.correctionDraft?.summary || ''), { max: 1200 }),
      proposedCorrectionNote: sanitizePlainText(String(rawState.correctionDraft?.proposedCorrectionNote || ''), { max: 1200 }),
    },
    summaryDraft: sanitizePlainText(String(rawState.summaryDraft || ''), { max: 12000 }),
    reviewedByUser: Boolean(rawState.reviewedByUser),
    updatedAt: rawState.updatedAt || null,
    migratedFrom:
      rawState.schemaVersion && rawState.schemaVersion !== SCHEMA_VERSION
        ? rawState.schemaVersion
        : undefined,
  };
}

/**
 * Rolls back v1 state safely to v0 without dropping draft notes or rule config.
 */
export function rollbackDataQualityPortalState(v1State) {
  if (!v1State || typeof v1State !== 'object') return null;
  return {
    schemaVersion: 'chs-data-quality-portal/v0',
    actorId: v1State.actorId || null,
    consentGranted: Boolean(v1State.consentGranted),
    selectedDatasetId: v1State.selectedDatasetId || SEED_DATASETS[0].id,
    ruleConfig: v1State.ruleConfig || { ...DEFAULT_RULE_CONFIG },
    correctionDraft: v1State.correctionDraft || {},
    summaryDraft: v1State.summaryDraft || '',
    reviewedByUser: Boolean(v1State.reviewedByUser),
  };
}

/**
 * Service for Municipal Water-Tanker Allocation, Schedules & Delivery Transparency (#724, #4311).
 * Handles authority filtering with match explanations, configurable source freshness,
 * import/deduplication, v1<->v2 migration/rollback, maintainer review transitions,
 * safe evidence metadata stripping, address masking, SLA calculation, checklist export,
 * editable issue summaries, ward-level advisory transparency, and local request logs.
 */

import { VERIFIED_WATER_TANKER_AUTHORITIES } from '../data/waterTankerAuthorities.js';
import {
  WATER_TANKER_SCHEMA_VERSION,
  validateWaterTankerAuthorityRecord,
  isRealDate,
} from '../data/waterTankerContract.js';
import {
  SOURCE_FRESHNESS_INTERVALS_DAYS,
  REVIEW_STATUSES,
  REPORT_TYPE_LABELS,
  EVIDENCE_POLICY,
} from '../constants/waterTanker.js';
import { redactPersonalData } from '../utils/dataMinimization.js';
import {
  stripImageMetadata,
  sanitizeEvidenceFilename,
  SUPPORTED_IMAGE_MIME_TYPES,
  MAX_EVIDENCE_IMAGE_BYTES,
} from '../utils/imageMetadataStripper.js';
import { createTankerSystem } from './waterTankerAllocationService.js';

export const WATER_TANKER_STORAGE_KEY = 'civicbridge_watertanker_requests';

const getDefaultStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Evaluates source freshness against configurable volatility-based intervals.
 * Prevents stale, unverified, or invalid-date records from appearing as current verified facts.
 */
export function evaluateSourceFreshness(
  authority,
  { now = new Date(), intervals = SOURCE_FRESHNESS_INTERVALS_DAYS } = {}
) {
  const meta = authority?.auditMetadata;
  const volatility = meta?.volatility || 'tariff';
  const intervalDays =
    Number.isInteger(authority?.freshnessIntervalDays) && authority.freshnessIntervalDays > 0
      ? authority.freshnessIntervalDays
      : intervals[volatility] || intervals.tariff || 90;

  if (!meta || !meta.lastVerified) {
    return {
      status: 'unverified',
      volatility,
      intervalDays,
      ageDays: null,
      isCurrentVerifiedFact: false,
      label: 'Unverified — Check Official Source',
      warning: 'No verification date recorded. Treat details as unverified.',
    };
  }

  if (!isRealDate(meta.lastVerified)) {
    return {
      status: 'invalid_date',
      volatility,
      intervalDays,
      ageDays: null,
      isCurrentVerifiedFact: false,
      label: 'Invalid Verification Date',
      warning: `Recorded last-verified date "${meta.lastVerified}" is invalid. Do not treat as current.`,
    };
  }

  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  const verifiedMs = Date.parse(`${meta.lastVerified}T00:00:00Z`);
  if (!Number.isFinite(nowMs) || !Number.isFinite(verifiedMs)) {
    return {
      status: 'invalid_date',
      volatility,
      intervalDays,
      ageDays: null,
      isCurrentVerifiedFact: false,
      label: 'Invalid Verification Date',
      warning: 'Unable to compute source freshness from date values.',
    };
  }

  if (verifiedMs > nowMs + MS_PER_DAY) {
    return {
      status: 'invalid_date',
      volatility,
      intervalDays,
      ageDays: null,
      isCurrentVerifiedFact: false,
      label: 'Future Verification Date (Invalid)',
      warning: 'Verification date is in the future. Maintainer review required.',
    };
  }

  const ageDays = Math.max(0, Math.floor((nowMs - verifiedMs) / MS_PER_DAY));
  if (ageDays > intervalDays) {
    return {
      status: 'stale',
      volatility,
      intervalDays,
      ageDays,
      isCurrentVerifiedFact: false,
      label: `Stale (${ageDays}d old; max ${intervalDays}d)`,
      warning: `Last verified ${ageDays} days ago, exceeding the ${intervalDays}-day ${volatility} freshness interval. Confirm current rules directly with the official authority.`,
    };
  }

  const isApproved = !authority?.reviewStatus || authority.reviewStatus === 'approved';
  const isSupported = !authority?.dataStatus || authority.dataStatus === 'supported';

  if (!isApproved || !isSupported) {
    return {
      status: 'unverified',
      volatility,
      intervalDays,
      ageDays,
      isCurrentVerifiedFact: false,
      label: 'Pending Verification / Incomplete',
      warning: `Record status is "${authority?.reviewStatus || authority?.dataStatus}". Verify directly with the issuing authority.`,
    };
  }

  return {
    status: 'current',
    volatility,
    intervalDays,
    ageDays,
    isCurrentVerifiedFact: true,
    label: `Current (${ageDays}d old)`,
    warning: null,
  };
}

const MATCH_FIELD_LABELS = {
  id: 'Record ID',
  name: 'Authority Name',
  shortCode: 'Short Code',
  managingAuthority: 'Issuing Authority',
  state: 'State / UT',
  city: 'City',
  district: 'District',
  zone: 'Zone',
  ward: 'Ward',
  category: 'Category',
  supply: 'Supply Criteria / Rules',
  schedule: 'Published Schedule Note',
};

/**
 * Computes matched fields & relevance score for an authority against a search query.
 */
function scoreAuthorityQuery(auth, rawQuery) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return { score: 0, matchedFields: [] };
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const matched = new Set();
  let score = 0;

  const checkField = (field, text, weight) => {
    if (!text) return;
    const lower = String(text).toLowerCase();
    if (lower === q) {
      matched.add(field);
      score += weight * 3;
    } else if (lower.includes(q)) {
      matched.add(field);
      score += weight * 2;
    } else if (tokens.length > 1 && tokens.every((t) => lower.includes(t))) {
      matched.add(field);
      score += weight;
    }
  };

  checkField('id', auth.id, 12);
  checkField('shortCode', auth.shortCode, 10);
  checkField('name', auth.name, 8);
  checkField('managingAuthority', auth.managingAuthority, 7);
  checkField('city', auth.city, 6);
  checkField('state', auth.state, 6);
  (auth.jurisdiction?.districts || []).forEach((d) => checkField('district', d, 5));
  (auth.zones || []).forEach((z) => checkField('zone', z, 5));
  (auth.wards || []).forEach((w) => checkField('ward', w, 5));
  (auth.categories || []).forEach((c) => checkField('category', c.replace(/_/g, ' '), 4));
  checkField('supply', auth.eligibilityConditions?.freeSupplyCriteria, 2);
  checkField('supply', auth.eligibilityConditions?.paidTankerRules, 2);
  checkField('schedule', auth.publishedSchedule?.summary, 2);

  return { score, matchedFields: Array.from(matched) };
}

/**
 * Combined search, filter, sort, and explainable match metadata for water authorities.
 * Never implies eligibility from a search match.
 */
export function searchAndSortWaterAuthorities(
  authorities = VERIFIED_WATER_TANKER_AUTHORITIES,
  filters = {},
  options = {}
) {
  const {
    state = 'All',
    city = 'All',
    ward = 'All',
    supplyType = 'all',
    category = 'all',
    freshness = 'all', // 'all' | 'current' | 'stale' | 'unverified'
    search = '',
    sortBy = 'relevance', // 'relevance' | 'freshness' | 'authority_az' | 'tariff_low_high'
  } = filters;

  const { now = new Date() } = options;
  const q = search.trim();
  const entries = [];

  for (const auth of authorities) {
    if (state !== 'All' && auth.state.toLowerCase() !== state.toLowerCase()) continue;
    if (city !== 'All' && auth.city.toLowerCase() !== city.toLowerCase()) continue;
    if (ward !== 'All' && !auth.wards.some((w) => w.toLowerCase().includes(ward.toLowerCase()))) continue;

    if (supplyType === 'free' && !auth.pricingStructure.isFreeRationed) continue;
    if (supplyType === 'paid' && auth.pricingStructure.isFreeRationed && auth.pricingStructure.standardRateInr === 0) {
      continue;
    }

    if (category !== 'all') {
      const cats = Array.isArray(auth.categories) ? auth.categories : [];
      if (!cats.includes(category)) continue;
    }

    const freshnessEval = evaluateSourceFreshness(auth, { now });
    if (freshness !== 'all' && freshnessEval.status !== freshness) continue;

    const { score, matchedFields } = scoreAuthorityQuery(auth, q);
    if (q && matchedFields.length === 0) continue;

    const readableFields = matchedFields.map((f) => MATCH_FIELD_LABELS[f] || f);
    const explanation = q
      ? `Matched in: ${readableFields.join(', ')}. Match indicates topical relevance only — not eligibility.`
      : 'No keyword filter applied; ordered by selected sort rule.';

    entries.push({
      auth,
      score,
      freshnessEval,
      meta: {
        id: auth.id,
        matchedFields,
        matchedFieldLabels: readableFields,
        explanation,
        freshnessStatus: freshnessEval.status,
        eligibilityDisclaimer: 'A search match does not imply eligibility for free or subsidized water supply.',
      },
    });
  }

  const freshnessRank = { current: 0, unverified: 1, stale: 2, invalid_date: 3 };

  entries.sort((a, b) => {
    if (sortBy === 'authority_az') {
      return a.auth.name.localeCompare(b.auth.name);
    }
    if (sortBy === 'tariff_low_high') {
      const diff = (a.auth.pricingStructure?.standardRateInr ?? Infinity) - (b.auth.pricingStructure?.standardRateInr ?? Infinity);
      if (diff !== 0) return diff;
      return a.auth.name.localeCompare(b.auth.name);
    }
    if (sortBy === 'freshness') {
      const rankDiff = (freshnessRank[a.freshnessEval.status] ?? 4) - (freshnessRank[b.freshnessEval.status] ?? 4);
      if (rankDiff !== 0) return rankDiff;
      const ageDiff = (a.freshnessEval.ageDays ?? Infinity) - (b.freshnessEval.ageDays ?? Infinity);
      if (ageDiff !== 0) return ageDiff;
      return a.auth.name.localeCompare(b.auth.name);
    }
    // Default predictable relevance ordering
    if (b.score !== a.score) return b.score - a.score;
    return a.auth.id.localeCompare(b.auth.id);
  });

  const matchMeta = {};
  for (const e of entries) {
    matchMeta[e.auth.id] = e.meta;
  }

  return {
    results: entries.map((e) => e.auth),
    matchMeta,
  };
}

/**
 * Filter water authorities by city, ward, supply type, state, category, freshness, and free-text search.
 * Backward-compatible wrapper around searchAndSortWaterAuthorities.
 */
export function filterWaterAuthorities(authorities = VERIFIED_WATER_TANKER_AUTHORITIES, filters = {}, options = {}) {
  return searchAndSortWaterAuthorities(authorities, filters, options).results;
}

/**
 * Extracts unique list of states present in the dataset.
 */
export function getAvailableStates(authorities = VERIFIED_WATER_TANKER_AUTHORITIES) {
  const set = new Set(authorities.map((a) => a.state).filter(Boolean));
  return ['All', ...Array.from(set).sort()];
}

/**
 * Extracts unique list of cities present in the dataset (optionally scoped by state).
 */
export function getAvailableCities(authorities = VERIFIED_WATER_TANKER_AUTHORITIES, selectedState = 'All') {
  const set = new Set(
    authorities
      .filter((a) => selectedState === 'All' || a.state.toLowerCase() === selectedState.toLowerCase())
      .map((a) => a.city)
  );
  return ['All', ...Array.from(set).sort()];
}

/**
 * Extracts unique list of wards for a given city (or all cities).
 */
export function getAvailableWards(authorities = VERIFIED_WATER_TANKER_AUTHORITIES, selectedCity = 'All') {
  const set = new Set();
  authorities.forEach((auth) => {
    if (selectedCity === 'All' || auth.city.toLowerCase() === selectedCity.toLowerCase()) {
      auth.wards.forEach((w) => set.add(w));
    }
  });
  return ['All', ...Array.from(set).sort()];
}

/**
 * Extracts unique list of categories present in the dataset.
 */
export function getAvailableCategories(authorities = VERIFIED_WATER_TANKER_AUTHORITIES) {
  const set = new Set();
  authorities.forEach((auth) => {
    (auth.categories || []).forEach((c) => set.add(c));
  });
  return ['all', ...Array.from(set).sort()];
}

/**
 * Migrates a v1 water authority record to schema v2 without dropping provenance fields.
 */
export function migrateAuthorityV1ToV2(record, { now = new Date() } = {}) {
  if (!record || typeof record !== 'object') {
    throw new TypeError('Record must be an object.');
  }
  if (record.schemaVersion === 2) return { ...record };

  const timestamp = now instanceof Date ? now.toISOString() : new Date(now).toISOString();
  const meta = record.auditMetadata || {};

  return {
    ...record,
    schemaVersion: WATER_TANKER_SCHEMA_VERSION,
    authorityLevel: record.authorityLevel || 'municipal',
    categories: Array.isArray(record.categories) ? [...record.categories] : ['tariff', 'paid_booking', 'grievance'],
    dataStatus: record.dataStatus || 'supported',
    reviewStatus: record.reviewStatus || 'approved',
    freshnessIntervalDays: record.freshnessIntervalDays || SOURCE_FRESHNESS_INTERVALS_DAYS.tariff,
    publishedSchedule: record.publishedSchedule || {
      status: 'missing',
      summary: 'No static ward-level tanker schedule circular is linked in this legacy record.',
      lastPublished: null,
      sourceUrl: null,
    },
    maintainerNotes: record.maintainerNotes || '',
    changelog: Array.isArray(record.changelog)
      ? [...record.changelog]
      : [
          {
            timestamp,
            action: 'migrated_v1_to_v2',
            reason: 'Automated migration from schema v1 to v2.',
            reviewer: 'system-migration',
          },
        ],
    auditMetadata: {
      ...meta,
      sourceTitle: meta.sourceTitle || `${record.name || 'Authority'} Official Source`,
      issuingAuthority: meta.issuingAuthority || record.managingAuthority || 'Municipal Water Authority',
      publicationDate: meta.publicationDate || meta.effectiveDate || meta.lastVerified || null,
      volatility: meta.volatility || 'tariff',
    },
  };
}

/**
 * Rolls back a v2 water authority record to schema v1 shape.
 */
export function rollbackAuthorityV2ToV1(record) {
  if (!record || typeof record !== 'object') {
    throw new TypeError('Record must be an object.');
  }
  const rest = { ...record };
  for (const key of [
    'schemaVersion',
    'authorityLevel',
    'categories',
    'dataStatus',
    'reviewStatus',
    'freshnessIntervalDays',
    'publishedSchedule',
    'maintainerNotes',
    'changelog',
  ]) {
    delete rest[key];
  }

  const legacyMeta = { ...(record.auditMetadata || {}) };
  for (const key of ['sourceTitle', 'issuingAuthority', 'publicationDate', 'volatility']) {
    delete legacyMeta[key];
  }

  return {
    ...rest,
    auditMetadata: legacyMeta,
  };
}

/**
 * Imports authority records safely: validates each record, prevents duplicate IDs,
 * and surfaces conflicting records instead of overwriting silently.
 */
export function importWaterAuthorityRecords(existing = [], incoming = [], options = {}) {
  const byId = new Map();
  existing.forEach((rec) => {
    if (rec?.id) byId.set(rec.id, rec);
  });

  const accepted = [];
  const rejected = [];
  const duplicates = [];
  const conflicts = [];

  incoming.forEach((raw, index) => {
    const errors = validateWaterTankerAuthorityRecord(raw, options);
    if (errors.length > 0) {
      rejected.push({ index, id: raw?.id || null, errors });
      return;
    }

    if (byId.has(raw.id)) {
      const prior = byId.get(raw.id);
      const isConflict =
        prior.pricingStructure?.standardRateInr !== raw.pricingStructure?.standardRateInr ||
        prior.auditMetadata?.sourceUrl !== raw.auditMetadata?.sourceUrl ||
        prior.managingAuthority !== raw.managingAuthority;

      if (isConflict) {
        conflicts.push({ index, id: raw.id, reason: 'Conflicting record values for existing stable ID.' });
      } else {
        duplicates.push({ index, id: raw.id, reason: 'Duplicate stable ID skipped during import.' });
      }
      return;
    }

    byId.set(raw.id, raw);
    accepted.push(raw);
  });

  return {
    accepted,
    rejected,
    duplicates,
    conflicts,
    merged: Array.from(byId.values()),
  };
}

/**
 * Applies a maintainer review transition with required reason & reviewer attribution.
 * Note: actual permission checks MUST also run server-side for persistent changes.
 */
export function transitionAuthorityReviewState(
  record,
  nextStatus,
  { reviewer, reason, now = new Date() } = {}
) {
  if (!record || typeof record !== 'object') {
    return { ok: false, error: 'Record is required.' };
  }
  if (!REVIEW_STATUSES.includes(nextStatus)) {
    return { ok: false, error: `Invalid review status "${nextStatus}".` };
  }
  if (!reviewer || typeof reviewer !== 'string' || !reviewer.trim()) {
    return { ok: false, error: 'Reviewer attribution is required.' };
  }
  if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
    return { ok: false, error: 'A review reason of at least 5 characters is required.' };
  }

  const timestamp = now instanceof Date ? now.toISOString() : new Date(now).toISOString();
  const prevStatus = record.reviewStatus || 'pending_review';
  const entry = {
    timestamp,
    action: nextStatus,
    previousStatus: prevStatus,
    reason: reason.trim(),
    reviewer: reviewer.trim(),
  };

  return {
    ok: true,
    record: {
      ...record,
      reviewStatus: nextStatus,
      changelog: [...(Array.isArray(record.changelog) ? record.changelog : []), entry],
    },
    entry,
  };
}

/**
 * Validates an optional evidence file and strips image metadata client-side.
 * Never falls back to returning unstripped raw bytes.
 */
export async function validateAndPrepareEvidenceFile(file, options = {}) {
  if (!file) {
    return { ok: false, error: 'No file selected.' };
  }
  const maxBytes = options.maxBytes || MAX_EVIDENCE_IMAGE_BYTES;
  const mimeType = typeof file.type === 'string' ? file.type.toLowerCase() : '';

  if (!SUPPORTED_IMAGE_MIME_TYPES.includes(mimeType)) {
    return {
      ok: false,
      error: `Unsupported file type "${mimeType || 'unknown'}". Allowed: JPEG, PNG, or WebP images only.`,
    };
  }
  if (typeof file.size === 'number' && file.size > maxBytes) {
    return {
      ok: false,
      error: `File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`,
    };
  }

  const result = await stripImageMetadata(file, { preferCanvas: options.preferCanvas ?? false });
  if (!result.ok) {
    return {
      ok: false,
      error: result.reason || 'Unable to safely validate and strip metadata from image.',
      metadataStatus: result.status,
    };
  }

  return {
    ok: true,
    sanitizedName: result.sanitizedName || sanitizeEvidenceFilename(file.name, mimeType),
    mimeType: result.mimeType || mimeType,
    sizeBytes: result.strippedSize ?? result.bytes?.length ?? file.size ?? 0,
    metadataStatus: result.status,
    removedFields: result.removedFields || [],
    remainingExposureNotice: EVIDENCE_POLICY.retentionNotice,
  };
}

/**
 * Address masking helper:
 * Protects exact residential addresses (door/flat/house numbers) in shared views and print summaries.
 * Retains only municipal ward, locality/landmark, and city.
 */
export function maskResidentialAddress(rawAddress, ward = '', city = '') {
  if (!rawAddress || typeof rawAddress !== 'string') {
    return ward && city ? `[Residential Address Redacted], ${ward}, ${city}` : '[Residential Address Redacted]';
  }

  // First apply general personal data redactions (phones, IDs)
  let scrubbed = redactPersonalData(rawAddress);

  // Mask typical Indian street address patterns (Flat/House/Plot/Door No/Apt/Floor)
  const streetPattern = /\b(?:flat\s*(?:no\.?|#)?\s*[a-z0-9-]+|house\s*(?:no\.?|#)?\s*[a-z0-9/-]+|plot\s*(?:no\.?|#)?\s*[a-z0-9/-]+|door\s*(?:no\.?|#)?\s*[a-z0-9/-]+|no\.?\s*[0-9]+[a-z]?|[0-9]+[a-z]?\s*,\s*(?:[a-z0-9\s]+(?:floor|block|tower|wing)))\b/gi;
  scrubbed = scrubbed.replace(streetPattern, '[Residential Unit Masked]');

  // If the result still starts with specific house numbers like "12/4" or "402,"
  scrubbed = scrubbed.replace(/^[\s#A-Z0-9/-]+,\s*/i, '[Residential Unit Masked], ');

  return scrubbed.trim();
}

/**
 * Calculates SLA elapsed status for water tanker deliveries.
 * Default SLA is 24 hours.
 */
export function calculateSlaStatus(requestDateInput, slaHours = 24) {
  if (!requestDateInput) {
    return { isDelayed: false, elapsedHours: 0, slaHours, status: 'within_sla', label: 'On Schedule' };
  }

  const reqTime = new Date(requestDateInput).getTime();
  if (isNaN(reqTime)) {
    return { isDelayed: false, elapsedHours: 0, slaHours, status: 'within_sla', label: 'On Schedule' };
  }

  const now = Date.now();
  const elapsedMillis = Math.max(0, now - reqTime);
  const elapsedHours = Math.floor(elapsedMillis / (1000 * 60 * 60));

  if (elapsedHours > slaHours) {
    return {
      isDelayed: true,
      elapsedHours,
      slaHours,
      status: 'overdue',
      label: `Delayed by ${elapsedHours - slaHours} hours (SLA: ${slaHours}h)`,
    };
  }

  if (elapsedHours >= slaHours * 0.75) {
    return {
      isDelayed: false,
      elapsedHours,
      slaHours,
      status: 'nearing_sla',
      label: `Nearing SLA (${elapsedHours}/${slaHours} hours elapsed)`,
    };
  }

  return {
    isDelayed: false,
    elapsedHours,
    slaHours,
    status: 'within_sla',
    label: `Within SLA (${elapsedHours}/${slaHours} hours elapsed)`,
  };
}

/**
 * Builds standard pre-delivery readiness checklist items for a given water authority.
 */
export function buildWaterTankerChecklistItems(authority) {
  const shortCode = authority?.shortCode || 'Municipal Water Authority';
  return [
    'Underground sump / overhead tank cleaned, disinfected, and lid unlocked',
    'Delivery hose path clear of vehicles, gates, and obstructions (min 10-ft clearance)',
    'Inlet delivery pipe and valve checked; pump motor powered and operational',
    `Official ${shortCode} booking token / acknowledgement number confirmed on mobile`,
    `Exact statutory rate confirmed (${authority?.pricingStructure?.standardRateInr ? `₹${authority.pricingStructure.standardRateInr}` : 'Free Supply Quota'}); cash/UPI ready`,
    `Verify municipal seal and inspection tag on ${shortCode} tanker cabin upon arrival`,
    'Confirm water discharge directly into domestic sump before signing trip sheet / sharing OTP',
  ];
}

/**
 * Exports a checklist as plain text preserving full official source context.
 * Does not require an account.
 */
export function buildChecklistExportText({
  authority,
  items = [],
  checked = [],
  now = new Date(),
}) {
  const freshness = evaluateSourceFreshness(authority, { now });
  const meta = authority?.auditMetadata || {};
  const lines = [
    `MUNICIPAL WATER TANKER DELIVERY READINESS CHECKLIST`,
    `Authority: ${authority?.name || 'Municipal Water Authority'}`,
    `Issuing Body: ${meta.issuingAuthority || authority?.managingAuthority || 'Unavailable'}`,
    `Jurisdiction: ${authority?.city || 'Unavailable'}, ${authority?.state || 'Unavailable'}`,
    `Source Title: ${meta.sourceTitle || 'Official Water Supply Charter'}`,
    `Official Source URL: ${meta.sourceUrl || 'Unavailable'}`,
    `Publication Date: ${meta.publicationDate || 'Unavailable'}`,
    `Last Verified Date: ${meta.lastVerified || 'Unavailable'} (${freshness.label})`,
    freshness.warning ? `WARNING: ${freshness.warning}` : 'Status: Within configured freshness interval.',
    `Generated: ${(now instanceof Date ? now : new Date(now)).toISOString()}`,
    `Notice: Local preparation aid only — does not submit any government request.`,
    '',
    'CHECKLIST ITEMS:',
    ...items.map((item) => `[${checked.includes(item) ? 'x' : ' '}] ${item}`),
    '',
    'Note: Only English official government circulars should be treated as authoritative.',
  ];
  return lines.join('\n');
}

/**
 * Builds an editable, neutral issue summary distinguishing reported observation from verified finding
 * and preserving official source context.
 */
export function buildEditableIssueSummary({
  authority,
  category = 'missed_delivery',
  incidentDate = '',
  ward = '',
  observation = '',
  evidenceInventory = [],
  now = new Date(),
}) {
  const meta = authority?.auditMetadata || {};
  const freshness = evaluateSourceFreshness(authority, { now });
  const categoryLabel = REPORT_TYPE_LABELS[category] || category.replace(/_/g, ' ');
  const safeObservation = maskResidentialAddress(observation || '[Describe observed issue without personal identifiers]', ward, authority?.city);
  const evidenceLines = evidenceInventory.length > 0
    ? evidenceInventory.map((item, idx) => `  ${idx + 1}. ${item}`).join('\n')
    : '  None attached (private optional evidence only)';

  return `DRAFT CITIZEN OBSERVATION SUMMARY (REVIEW BEFORE SHARING)
Status: Reported observation — NOT a verified finding or submitted government complaint.

Authority: ${authority?.name || 'Municipal Water Authority'} (${authority?.id || 'unknown'})
Issuing Body: ${meta.issuingAuthority || authority?.managingAuthority || 'Unavailable'}
Jurisdiction: ${ward || 'Ward not specified'}, ${authority?.city || ''}, ${authority?.state || ''}
Issue Category: ${categoryLabel}
Observed Date(s): ${incidentDate || 'Not specified'}

Observation Details (Zero-PII Redacted Preview):
${safeObservation}

Evidence Inventory (Kept Private by Default):
${evidenceLines}

Official Source References:
- Source Title: ${meta.sourceTitle || 'Official Water Supply Charter'}
- Official URL: ${meta.sourceUrl || 'Unavailable'}
- Publication Date: ${meta.publicationDate || 'Unavailable'}
- Last Verified: ${meta.lastVerified || 'Unavailable'} (${freshness.label})
${freshness.warning ? `- Freshness Notice: ${freshness.warning}\n` : ''}
Important Boundary:
Civic Help Setu does NOT submit this summary to any government authority. Review carefully, remove any personal data, and submit directly through the official grievance portal (external site).`;
}

/**
 * Generates structured, printable escalation letter text for unfulfilled / delayed tanker deliveries.
 */
export function generateEscalationLetterText({
  requestLog,
  authority,
  tierIndex = 0,
}) {
  const auth = authority || {};
  const escTier = auth.escalationMatrix?.[tierIndex] || auth.escalationMatrix?.[0] || {
    role: 'Assistant Engineer (Water Supply)',
    authority: auth.managingAuthority || 'Municipal Water Supply Department',
    statutorySlaHours: 24,
    phone: '1916',
  };

  const maskedAddress = maskResidentialAddress(requestLog?.address, requestLog?.ward, auth.city);
  const bookingRef = requestLog?.bookingReference || 'N/A';
  const bookingDate = requestLog?.requestDate ? new Date(requestLog.requestDate).toLocaleString('en-IN') : 'N/A';
  const slaStatus = calculateSlaStatus(requestLog?.requestDate, escTier.statutorySlaHours);
  const meta = auth.auditMetadata || {};
  const freshness = evaluateSourceFreshness(auth);

  return `FORMAL CITIZEN REPRESENTATION: NON-DELIVERY OF MUNICIPAL WATER TANKER
(Drafted on Civic Help Setu — NOT submitted automatically. Review and file on the official portal.)

Date of Grievance: ${new Date().toLocaleDateString('en-IN')}
To:
The ${escTier.role}
${escTier.authority}
${auth.city ? `${auth.city}, ${auth.state}` : 'Municipal Corporation'}

Subject: Formal Escalation for Unacknowledged / Undelivered Municipal Water Tanker
Reference Booking Token: ${bookingRef}

Respected Sir / Madam,

I am writing to register an urgent non-delivery grievance regarding a domestic water tanker booked through the official municipal channels of ${auth.name || 'the Municipal Water Board'}.

Details of Request (Citizen-Reported Observation):
--------------------------------------------------------------------------------
1. Citizen Reference Token : ${bookingRef}
2. Request Logged Date     : ${bookingDate}
3. Ward / Locality         : ${requestLog?.ward || 'Registered Ward'} (${auth.city || 'Municipal Area'})
4. Delivery Address        : ${maskedAddress}
5. Capacity Booked         : ${requestLog?.capacityLitres ? `${requestLog.capacityLitres} Litres` : 'Standard Tanker'}
6. Statutory SLA           : ${escTier.statutorySlaHours} Hours
7. Status at Escalation    : ${slaStatus.label} (${slaStatus.elapsedHours} hours elapsed)
--------------------------------------------------------------------------------

Reason for Escalation:
The citizen request was duly logged as per the official municipal protocol. The statutory delivery SLA of ${escTier.statutorySlaHours} hours has elapsed without fulfillment or driver dispatch intimation. Our household / residential colony is experiencing critical drinking water distress.

Grievance Redressal Relief Sought:
1. Immediate expedited dispatch of the requested municipal water tanker to the above-mentioned ward locality.
2. Written or SMS intimation of the assigned vehicle registration and depot control officer.
3. Waiver of delay penalty and assurance of potable water standards.

Official Source Reference Preserved:
- Source Title: ${meta.sourceTitle || 'Official Water Supply Charter'}
- Official URL: ${meta.sourceUrl || 'Unavailable'}
- Publication Date: ${meta.publicationDate || 'Unavailable'}
- Last Verified: ${meta.lastVerified || 'Unavailable'} (${freshness.label})

Respectfully submitted,
Resident / Consumer (Citizen Representation)
Contact Phone: [Redacted for Privacy / As registered with ${bookingRef}]
Official Grievance Redressal Portal (External): ${escTier.grievancePortalUrl || 'Unavailable — confirm with ward office'}
Helpline Reference: ${escTier.phone || '1916'}
`;
}

/**
 * Generates an illustrative, read-only ward-level transparency snapshot using
 * the existing #2775 equitable allocation engine (waterTankerAllocationService.js).
 * Clearly marked isIllustrative: true — NOT live municipal telemetry.
 */
export function getIllustrativeWardTransparencySummary() {
  const fixedNow = Date.parse('2026-03-10T10:00:00.000Z');
  const system = createTankerSystem({
    now: () => fixedNow,
    salt: 'illustrative-transparency-demo-salt-only',
  });

  const adminActor = { id: 'seed-admin', role: 'admin' };
  const wardActor1 = { id: 'ward-officer-1', role: 'ward_officer', wards: ['W78', 'W79'] };
  const dispatcher = { id: 'disp-1', role: 'dispatcher' };

  system.registerWard(adminActor, { id: 'W78', population: 42000, vulnerabilityIndex: 0.72 });
  system.registerWard(adminActor, { id: 'W79', population: 38000, vulnerabilityIndex: 0.45 });
  system.registerWard(adminActor, { id: 'W140', population: 50000, vulnerabilityIndex: 0.3 });

  const rq1 = system.submitRequest(wardActor1, {
    ward: 'W78',
    requestedLitres: 60000,
    forDate: '2026-03-10',
    reasonCode: 'shortage',
    observedAt: '2026-03-10T06:00:00.000Z',
  });
  system.submitRequest(wardActor1, {
    ward: 'W79',
    requestedLitres: 48000,
    forDate: '2026-03-10',
    reasonCode: 'pipeline_break',
    observedAt: '2026-03-10T06:30:00.000Z',
  });

  const d1 = system.createDispatch(dispatcher, {
    ward: 'W78',
    requestId: rq1.id,
    plate: 'DL01AB1234',
    tankerCapacityL: 6000,
    plannedLitres: 6000,
    dispatchedAt: '2026-03-10T07:00:00.000Z',
  });
  system.confirmDelivery(wardActor1, {
    dispatchId: d1.id,
    deliveredLitres: 6000,
    deliveredAt: '2026-03-10T08:30:00.000Z',
    method: 'ward_officer',
  });

  system.submitComplaint(
    { id: 'cit-1', role: 'citizen' },
    {
      ward: 'W79',
      type: 'not_delivered',
      reporterKey: 'anon-sample-1',
    }
  );

  // Public view automatically suppresses complaint counts below threshold (<5) and omits vehicle data.
  const view = system.dashboard(null);

  return {
    ...view,
    isIllustrative: true,
    notice:
      'Illustrative sample using the equitable allocation engine (wta-rules-1) — NOT live municipal telemetry. Complaint counts below 5 are suppressed to protect privacy. No vehicle plates or personal identifiers are exposed.',
  };
}

/**
 * Local Storage CRUD for Citizen Request Logs
 */
export function getSavedRequests(storage = getDefaultStorage()) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(WATER_TANKER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRequest(requestItem, storage = getDefaultStorage()) {
  if (!storage || !requestItem) return false;
  try {
    const list = getSavedRequests(storage);
    const existingIndex = list.findIndex((r) => r.id === requestItem.id);

    const now = new Date().toISOString();
    const itemToSave = {
      ...requestItem,
      updatedAt: now,
    };

    if (existingIndex >= 0) {
      list[existingIndex] = itemToSave;
    } else {
      itemToSave.createdAt = now;
      list.unshift(itemToSave);
    }

    storage.setItem(WATER_TANKER_STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function deleteSavedRequest(requestId, storage = getDefaultStorage()) {
  if (!storage || !requestId) return false;
  try {
    const list = getSavedRequests(storage);
    const updated = list.filter((r) => r.id !== requestId);
    storage.setItem(WATER_TANKER_STORAGE_KEY, JSON.stringify(updated));
    return true;
  } catch {
    return false;
  }
}

export function clearAllSavedRequests(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(WATER_TANKER_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}


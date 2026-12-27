/**
 * Pure domain engine for Streetlight Failure Mapping and Repair Service-Level
 * Monitor (#4294).
 *
 * Responsibilities:
 *  - Versioned catalog validation, deduplication, and conflict rejection at ingestion
 *  - Configurable volatility-based source freshness evaluation (blocking stale claims)
 *  - 5-tier jurisdiction & authority mapping (Municipal / Institutional / District / State / Central)
 *  - Deterministic multi-factor search with explicit ranking explanation
 *  - Ward-cell timeline analysis (repeat outages, accessibility impact, IST SLA comparison)
 *  - Draft v1 <-> v2 schema migration and rollback
 *  - Editable structured summary generation with strict review gate
 *  - Correction & appeal payload validation + field-level audit diffing
 *  - Sensitive-input / PII leakage prevention
 */

import {
  ACCESSIBILITY_CONCERNS,
  ACCESSIBILITY_CONCERN_LABELS,
  APPEAL_TARGETS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  AUTHORITY_LEVEL_SCOPE_NOTES,
  CORRECTION_REASONS,
  DEFAULT_CHECKLIST_TEMPLATE,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_ITEM_LABELS,
  EVIDENCE_ITEM_TYPES,
  FRESHNESS_TIERS,
  MODERATION_STATES,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  REVIEW_ACTIONS,
  SITE_OWNERSHIP_OPTIONS,
  SORT_OPTIONS,
  STREETLIGHT_DRAFT_SCHEMA_VERSION,
  STREETLIGHT_ISSUE_LABELS,
  STREETLIGHT_ISSUE_TYPES,
  STREETLIGHT_MONITOR_SCHEMA_VERSION,
  TIMELINE_EVENT_KINDS,
  TIMELINE_EVENT_LABELS,
  VERIFICATION_STATUSES,
  WARD_GRID_CELLS,
} from '../constants/streetlightMonitor.js';
import {
  STREETLIGHT_APPROVED_HOSTS,
  STREETLIGHT_SOURCE_CATALOG,
  STREETLIGHT_SUPPORTED_STATES,
} from '../data/streetlightMonitorCatalog.js';
import { inspectStringForPII } from './piiLeakageGuardService.js';
import { sanitizePlainText, safeHttpUrl } from '../utils/safeContent.js';

const MS_PER_DAY = 86_400_000;
const IST_OFFSET_MINUTES = 330;

const LEGACY_CATEGORY_TO_V2 = Object.freeze({
  'Light out': 'broken_streetlight',
  'Dark stretch': 'dark_stretch',
  'Flickering or dim': 'flickering_or_dim',
  'Streetlight pole repair': 'broken_streetlight',
});

const LEGACY_KIND_TO_V2 = Object.freeze({
  'Outage observed': 'outage_observed',
  'Complaint lodged': 'complaint_lodged',
  'Repair reported': 'repair_reported',
  'Official repair record checked': 'official_repair_record_checked',
  'Lighting observed working': 'lighting_observed_working',
});

const LEGACY_IMPACT_TO_V2 = Object.freeze({
  'Not recorded': 'none',
  'Crossing visibility': 'crossing_visibility',
  'Step-free route': 'step_free_route',
  'Bus stop access': 'bus_stop_access',
  'Tactile path': 'tactile_path',
  'Entrance or ramp': 'school_hospital_entrance',
});

const LEGACY_PROOF_TO_V2 = Object.freeze({
  'No evidence recorded': 'none',
  'Dated note': 'dated_note',
  'Redacted photograph': 'redacted_photo',
  'Complaint receipt': 'complaint_receipt',
  'Municipal status record': 'municipal_status_record',
  'Signed repair update': 'signed_repair_update',
});

const V2_KIND_TO_LEGACY = Object.freeze(
  Object.fromEntries(Object.entries(LEGACY_KIND_TO_V2).map(([k, v]) => [v, k])),
);

const V2_IMPACT_TO_LEGACY = Object.freeze(
  Object.fromEntries(Object.entries(LEGACY_IMPACT_TO_V2).map(([k, v]) => [v, k])),
);

const V2_PROOF_TO_LEGACY = Object.freeze(
  Object.fromEntries(Object.entries(LEGACY_PROOF_TO_V2).map(([k, v]) => [v, k])),
);

const LEGACY_AREA_TO_STATE = Object.freeze({
  TN: 'Tamil Nadu',
  MH: 'Maharashtra',
});

const STATE_TO_LEGACY_AREA = Object.freeze({
  'Tamil Nadu': 'TN',
  Maharashtra: 'MH',
});

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function currentUtcDate() {
  return new Date().toISOString().slice(0, 10);
}

export function currentIstDateTime(nowMs = Date.now()) {
  return new Date(nowMs + IST_OFFSET_MINUTES * 60_000).toISOString().slice(0, 16);
}

export function isValidIstDateTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return false;
  }
  return isValidIsoDate(value.slice(0, 10));
}

function parseIstTimestampMs(value) {
  return Date.parse(`${value}:00+05:30`);
}

export function validateSafeOfficialUrl(urlValue, stateKey, approvedHostsMap = STREETLIGHT_APPROVED_HOSTS) {
  const safe = safeHttpUrl(urlValue);
  if (!safe) return { ok: false, reason: 'URL must be a valid HTTPS URL without embedded credentials.' };
  let parsed;
  try {
    parsed = new URL(safe);
  } catch {
    return { ok: false, reason: 'Malformed URL.' };
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    return { ok: false, reason: 'Only HTTPS official URLs without credentials are allowed.' };
  }
  const allowedHosts = approvedHostsMap?.[stateKey];
  if (Array.isArray(allowedHosts) && allowedHosts.length > 0 && !allowedHosts.includes(parsed.host)) {
    return {
      ok: false,
      reason: `Host "${parsed.host}" is not in the approved government domains for "${stateKey}".`,
    };
  }
  return { ok: true, url: parsed.href };
}

export function validateWardCode(wardCode) {
  return (
    typeof wardCode === 'string' &&
    /^[A-Z0-9][A-Z0-9-]{0,11}$/.test(wardCode.trim()) &&
    !/\d{5}/.test(wardCode)
  );
}

const VERIFIED_CATALOG_URLS = new Set(
  STREETLIGHT_SOURCE_CATALOG.map((record) => record?.source?.url).filter(Boolean),
);

/**
 * Scans user-entered text for personal identifiers or credential-like patterns.
 * Excludes exact verified catalog official URLs from high-entropy token warnings
 * so preserved citations do not falsely block summary export.
 */
export function scanSensitiveInput(text) {
  if (typeof text !== 'string' || !text.trim()) return { clean: true, reasons: [] };
  const reasons = [];
  let textWithoutVerifiedUrls = text;
  for (const officialUrl of VERIFIED_CATALOG_URLS) {
    if (textWithoutVerifiedUrls.includes(officialUrl)) {
      textWithoutVerifiedUrls = textWithoutVerifiedUrls.split(officialUrl).join(' ');
    }
  }
  const pii = inspectStringForPII(textWithoutVerifiedUrls);
  if (!pii.clean) {
    for (const v of pii.violations) reasons.push(v.type);
  }
  if (/\b(?:aadhaar|uidai|password|passcode|otp|cvv|upi|ifsc|pin\s*code)\b/i.test(textWithoutVerifiedUrls)) {
    reasons.push('SENSITIVE_KEYWORD');
  }
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(textWithoutVerifiedUrls)) {
    reasons.push('EMAIL_ADDRESS');
  }
  if (/\b(?:\d[ -]*?){12,19}\b/.test(textWithoutVerifiedUrls)) {
    reasons.push('LONG_NUMERIC_IDENTIFIER');
  }
  return { clean: reasons.length === 0, reasons: [...new Set(reasons)] };
}

/**
 * Validates a single versioned catalog record before ingestion or publication.
 */
export function validateCatalogRecord(record, approvedHostsMap = STREETLIGHT_APPROVED_HOSTS) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: ['Record must be a plain object.'] };
  }

  if (typeof record.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(record.id)) {
    errors.push('Record id must be a stable lowercase kebab-case identifier.');
  }
  if (record.schemaVersion !== STREETLIGHT_MONITOR_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion: expected ${STREETLIGHT_MONITOR_SCHEMA_VERSION}.`);
  }
  if (!Number.isInteger(record.recordVersion) || record.recordVersion < 1) {
    errors.push('recordVersion must be a positive integer.');
  }
  if (typeof record.title !== 'string' || !record.title.trim()) {
    errors.push('title is required.');
  }
  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`Invalid authorityLevel: ${record.authorityLevel}.`);
  }
  if (!RECORD_CATEGORIES.includes(record.category)) {
    errors.push(`Invalid category: ${record.category}.`);
  }
  if (!VERIFICATION_STATUSES.includes(record.verificationStatus)) {
    errors.push(`Invalid verificationStatus: ${record.verificationStatus}.`);
  }
  if (!record.freshnessTier || !Object.hasOwn(FRESHNESS_TIERS, record.freshnessTier)) {
    errors.push(`Invalid freshnessTier: ${record.freshnessTier}.`);
  }
  if (!Number.isInteger(record.reviewIntervalDays) || record.reviewIntervalDays < 1 || record.reviewIntervalDays > 365) {
    errors.push('reviewIntervalDays must be an integer between 1 and 365.');
  }

  const jur = record.jurisdiction;
  if (!jur || typeof jur !== 'object' || !AUTHORITY_LEVELS.includes(jur.scope)) {
    errors.push('jurisdiction.scope must match a valid authority level.');
  } else if (typeof jur.state !== 'string' || !STREETLIGHT_SUPPORTED_STATES.includes(jur.state)) {
    errors.push(`Unsupported or missing jurisdiction.state: ${jur.state}.`);
  }

  const src = record.source;
  if (!src || typeof src !== 'object') {
    errors.push('source metadata object is required.');
  } else {
    if (typeof src.title !== 'string' || !src.title.trim()) errors.push('source.title is required.');
    if (typeof src.issuingAuthority !== 'string' || !src.issuingAuthority.trim()) {
      errors.push('source.issuingAuthority is required.');
    }
    if (typeof src.jurisdiction !== 'string' || !src.jurisdiction.trim()) {
      errors.push('source.jurisdiction is required.');
    }
    const urlCheck = validateSafeOfficialUrl(src.url, jur?.state, approvedHostsMap);
    if (!urlCheck.ok) errors.push(urlCheck.reason);

    if (!isValidIsoDate(src.lastVerifiedDate)) {
      errors.push('source.lastVerifiedDate must be a valid YYYY-MM-DD date.');
    }
    if (src.publicationDate !== null && src.publicationDate !== undefined && !isValidIsoDate(src.publicationDate)) {
      errors.push('source.publicationDate must be null or a valid YYYY-MM-DD date.');
    }
    if (src.effectiveDate !== null && src.effectiveDate !== undefined && !isValidIsoDate(src.effectiveDate)) {
      errors.push('source.effectiveDate must be null or a valid YYYY-MM-DD date.');
    }
    if (
      isValidIsoDate(src.publicationDate) &&
      isValidIsoDate(src.lastVerifiedDate) &&
      src.publicationDate > src.lastVerifiedDate
    ) {
      errors.push('source.publicationDate cannot be later than source.lastVerifiedDate.');
    }
  }

  if (!Array.isArray(record.supportedIssueTypes) || record.supportedIssueTypes.length === 0) {
    errors.push('supportedIssueTypes must be a non-empty array.');
  } else if (record.supportedIssueTypes.some((t) => !STREETLIGHT_ISSUE_TYPES.includes(t))) {
    errors.push('supportedIssueTypes contains an unknown issue type.');
  }

  if (typeof record.officialRequirement !== 'string' || !record.officialRequirement.trim()) {
    errors.push('officialRequirement text is required.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Ingests catalog rows with validation, identical-duplicate collapse, and
 * conflicting-duplicate rejection.
 */
export function ingestCatalogRecords(rows, { referenceDate = DEFAULT_REFERENCE_DATE } = {}) {
  if (!Array.isArray(rows)) {
    throw new Error('Catalog ingestion expects an array of records.');
  }
  const byId = new Map();
  for (const row of rows) {
    const check = validateCatalogRecord(row);
    if (!check.valid) {
      throw new Error(`Invalid record "${row?.id || 'unknown'}": ${check.errors.join(' ')}`);
    }
    if (isValidIsoDate(referenceDate) && row.source.lastVerifiedDate > referenceDate) {
      throw new Error(`Record "${row.id}" has a future lastVerifiedDate (${row.source.lastVerifiedDate}).`);
    }
    const prior = byId.get(row.id);
    if (prior) {
      if (JSON.stringify(prior) !== JSON.stringify(row)) {
        throw new Error(`Conflicting duplicate record detected for id "${row.id}".`);
      }
      continue;
    }
    byId.set(row.id, row);
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

/**
 * Evaluates source freshness against configurable volatility intervals.
 * Prevents stale, disputed, retired, missing, or unverified records from being
 * presented as current verified facts.
 */
export function evaluateFreshness(
  record,
  {
    referenceDate = currentUtcDate(),
    reviewState = 'approved',
    intervalOverrides = {},
  } = {},
) {
  const tierConfig = FRESHNESS_TIERS[record?.freshnessTier] || FRESHNESS_TIERS.municipal_directory;
  const overrideDays = intervalOverrides?.[record?.freshnessTier] ?? intervalOverrides?.[record?.id];
  const maxAgeDays =
    Number.isInteger(overrideDays) && overrideDays >= 1
      ? overrideDays
      : Number.isInteger(record?.reviewIntervalDays) && record.reviewIntervalDays >= 1
        ? record.reviewIntervalDays
        : tierConfig.defaultDays;

  if (reviewState === 'retired') {
    return {
      status: 'retired',
      isStale: true,
      canPresentAsVerifiedFact: false,
      ageDays: null,
      maxAgeDays,
      label: 'Retired — no longer active',
    };
  }

  const verifiedDate = record?.source?.lastVerifiedDate;
  if (!isValidIsoDate(verifiedDate) || !isValidIsoDate(referenceDate) || verifiedDate > referenceDate) {
    return {
      status: 'unverified_date',
      isStale: true,
      canPresentAsVerifiedFact: false,
      ageDays: null,
      maxAgeDays,
      label: 'Unverified verification date — do not treat as current',
    };
  }

  const ageDays = Math.floor((Date.parse(referenceDate) - Date.parse(verifiedDate)) / MS_PER_DAY);
  const isStale = ageDays >= maxAgeDays;

  if (reviewState === 'pending' || reviewState === 'revise') {
    return {
      status: isStale ? 'stale_disputed' : 'disputed',
      isStale,
      canPresentAsVerifiedFact: false,
      ageDays,
      maxAgeDays,
      label: isStale
        ? `Stale (${ageDays}d > ${maxAgeDays}d) & disputed — maintainer review pending`
        : 'Disputed — correction review pending',
    };
  }

  if (isStale) {
    return {
      status: 'stale',
      isStale: true,
      canPresentAsVerifiedFact: false,
      ageDays,
      maxAgeDays,
      label: `Stale (${ageDays}d since check; interval ${maxAgeDays}d) — verify with authority`,
    };
  }

  if (!reviewState || reviewState === 'unavailable') {
    return {
      status: 'review_unavailable',
      isStale: false,
      canPresentAsVerifiedFact: false,
      ageDays,
      maxAgeDays,
      label: 'Live review status unavailable — verify directly before relying',
    };
  }

  if (record.verificationStatus === 'missing' || record.verificationStatus === 'unsupported') {
    return {
      status: record.verificationStatus,
      isStale: false,
      canPresentAsVerifiedFact: false,
      ageDays,
      maxAgeDays,
      label:
        record.verificationStatus === 'missing'
          ? 'Local data unavailable — confirm directly'
          : 'Unsupported municipal channel — confirm facilities operator',
    };
  }

  if (record.verificationStatus === 'conflicting') {
    return {
      status: 'conflicting',
      isStale: false,
      canPresentAsVerifiedFact: false,
      ageDays,
      maxAgeDays,
      label: 'Overlapping / conflicting jurisdiction — confirm asset owner',
    };
  }

  return {
    status: record.verificationStatus === 'partial' ? 'partial' : 'fresh',
    isStale: false,
    canPresentAsVerifiedFact: reviewState === 'approved' || reviewState === 'rejected',
    ageDays,
    maxAgeDays,
    label:
      record.verificationStatus === 'partial'
        ? `Checked ${verifiedDate} (partial coverage)`
        : `Verified fresh (checked ${verifiedDate})`,
  };
}

/**
 * Combines the versioned catalog with live review overlays and freshness gates.
 */
export function getStreetlightCatalog({
  records = STREETLIGHT_SOURCE_CATALOG,
  reviewMap = {},
  referenceDate = currentUtcDate(),
  intervalOverrides = {},
  reviewServiceAvailable = true,
} = {}) {
  const ingested = ingestCatalogRecords(records, { referenceDate });
  return ingested.map((record) => {
    const liveReview = reviewMap?.[record.id] || null;
    const effectiveReviewState = liveReview?.state || (reviewServiceAvailable ? 'approved' : 'unavailable');
    const freshness = evaluateFreshness(record, {
      referenceDate,
      reviewState: effectiveReviewState,
      intervalOverrides,
    });
    const effectiveUrl =
      liveReview?.correctedFields?.url && validateSafeOfficialUrl(liveReview.correctedFields.url, record.jurisdiction.state).ok
        ? liveReview.correctedFields.url
        : record.source.url;
    const effectiveRequirement =
      liveReview?.correctedFields?.officialRequirement && typeof liveReview.correctedFields.officialRequirement === 'string'
        ? sanitizePlainText(liveReview.correctedFields.officialRequirement)
        : record.officialRequirement;

    return {
      ...record,
      source: {
        ...record.source,
        url: effectiveUrl,
      },
      officialRequirement: freshness.canPresentAsVerifiedFact
        ? effectiveRequirement
        : 'Current verified claim withheld because this source is stale, disputed, incomplete, or unavailable. Open the official destination or contact the authority directly to confirm current requirements.',
      rawOfficialRequirementPreview: effectiveRequirement,
      slaMinutes: freshness.canPresentAsVerifiedFact ? record.slaMinutes : null,
      reviewMeta: {
        state: effectiveReviewState,
        revision: Number.isSafeInteger(liveReview?.revision) ? liveReview.revision : 0,
        reason: liveReview?.reason || null,
        updatedAt: liveReview?.updatedAt || null,
        updatedBy: liveReview?.updatedBy || null,
      },
      freshness,
    };
  });
}

function tokenizeQuery(query) {
  return String(query || '')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Deterministic multi-factor search with explicit ranking explanation.
 */
export function searchStreetlightCatalog(
  catalog,
  {
    query = '',
    state = 'all',
    authorityLevel = 'all',
    category = 'all',
    issueType = 'all',
    verificationStatus = 'all',
    reviewQueueOnly = false,
    sortBy = 'relevance',
  } = {},
) {
  const safeSort = SORT_OPTIONS.includes(sortBy) ? sortBy : 'relevance';
  const words = tokenizeQuery(query);

  const filtered = [];
  for (const record of catalog) {
    if (state !== 'all' && state !== 'unavailable') {
      if (record.jurisdiction.state !== state && record.jurisdiction.state !== 'All-India / Central') {
        continue;
      }
    }
    if (state === 'unavailable' && record.authorityLevel === 'municipal') {
      continue;
    }
    if (authorityLevel !== 'all' && record.authorityLevel !== authorityLevel) continue;
    if (category !== 'all' && record.category !== category) continue;
    if (issueType !== 'all' && !record.supportedIssueTypes.includes(issueType)) continue;
    if (verificationStatus !== 'all' && record.verificationStatus !== verificationStatus) continue;
    if (reviewQueueOnly && !['pending', 'revise'].includes(record.reviewMeta?.state)) continue;

    const searchableFields = {
      id: record.id.toLowerCase(),
      title: record.title.toLowerCase(),
      authority: record.source.issuingAuthority.toLowerCase(),
      location: `${record.jurisdiction.state} ${record.jurisdiction.district || ''} ${record.jurisdiction.municipality || ''}`.toLowerCase(),
      category: `${record.category} ${record.authorityLevel}`.toLowerCase(),
      body: `${record.rawOfficialRequirementPreview || record.officialRequirement} ${record.explanatoryTip}`.toLowerCase(),
    };

    const combined = Object.values(searchableFields).join(' ');
    if (words.length > 0 && !words.every((w) => combined.includes(w))) {
      continue;
    }

    let score = 0;
    const matchedIn = new Set();
    for (const w of words) {
      if (searchableFields.id === w || searchableFields.id.includes(w)) {
        score += 40;
        matchedIn.add('recordId');
      }
      if (searchableFields.location.includes(w)) {
        score += 30;
        matchedIn.add('location');
      }
      if (searchableFields.authority.includes(w)) {
        score += 25;
        matchedIn.add('authority');
      }
      if (searchableFields.title.includes(w)) {
        score += 20;
        matchedIn.add('title');
      }
      if (searchableFields.category.includes(w)) {
        score += 15;
        matchedIn.add('category');
      }
      if (searchableFields.body.includes(w)) {
        score += 8;
        matchedIn.add('guidance');
      }
    }
    if (state !== 'all' && record.jurisdiction.state === state) {
      score += 20;
      matchedIn.add('exactState');
    }
    if (record.freshness?.canPresentAsVerifiedFact) {
      score += 10;
    }

    filtered.push({
      record,
      score,
      matchedFields: [...matchedIn],
    });
  }

  const tierRank = (level) => {
    const idx = AUTHORITY_LEVELS.indexOf(level);
    return idx === -1 ? 99 : idx;
  };

  filtered.sort((a, b) => {
    if (safeSort === 'authority_tier') {
      const tierDiff = tierRank(a.record.authorityLevel) - tierRank(b.record.authorityLevel);
      if (tierDiff !== 0) return tierDiff;
    } else if (safeSort === 'freshness') {
      const freshA = a.record.freshness?.canPresentAsVerifiedFact ? 0 : 1;
      const freshB = b.record.freshness?.canPresentAsVerifiedFact ? 0 : 1;
      if (freshA !== freshB) return freshA - freshB;
      const ageA = a.record.freshness?.ageDays ?? 9999;
      const ageB = b.record.freshness?.ageDays ?? 9999;
      if (ageA !== ageB) return ageA - ageB;
    } else if (safeSort === 'relevance') {
      if (b.score !== a.score) return b.score - a.score;
      const tierDiff = tierRank(a.record.authorityLevel) - tierRank(b.record.authorityLevel);
      if (tierDiff !== 0) return tierDiff;
    }
    return a.record.id.localeCompare(b.record.id, 'en');
  });

  const rankingExplanation =
    safeSort === 'id_asc'
      ? 'Sorted deterministically by stable source identifier (A-Z).'
      : safeSort === 'authority_tier'
        ? 'Sorted by jurisdiction level (Municipal -> Institutional -> District -> State -> Central), with stable source ID tiebreaker.'
        : safeSort === 'freshness'
          ? 'Sorted by verified freshness status and lowest age in days, with stable source ID tiebreaker.'
          : 'Sorted deterministically by query field match score (record ID > location > authority > title > category > guidance), exact state match, verified freshness, authority level, and source ID tiebreaker.';

  return {
    items: filtered.map((entry) => ({
      ...entry.record,
      matchScore: entry.score,
      matchedFields: entry.matchedFields,
    })),
    total: filtered.length,
    rankingExplanation,
    appliedSort: safeSort,
  };
}

/**
 * Maps an outage report or follow-up need across the 5 distinct jurisdiction tiers.
 */
export function mapIssueToAuthorities({
  state = 'All-India / Central',
  issueType = 'broken_streetlight',
  ownership = 'municipal_street',
  catalog = STREETLIGHT_SOURCE_CATALOG,
} = {}) {
  const safeIssue = STREETLIGHT_ISSUE_TYPES.includes(issueType) ? issueType : 'broken_streetlight';
  const safeOwnership = SITE_OWNERSHIP_OPTIONS.includes(ownership) ? ownership : 'municipal_street';
  const stateSupported = STREETLIGHT_SUPPORTED_STATES.includes(state) && state !== 'All-India / Central';

  const municipalRecords = stateSupported
    ? catalog.filter((r) => r.authorityLevel === 'municipal' && r.jurisdiction.state === state)
    : [];
  const stateRecords = stateSupported
    ? catalog.filter((r) => r.authorityLevel === 'state' && r.jurisdiction.state === state)
    : [];
  const districtRecords = catalog.filter((r) => r.authorityLevel === 'district');
  const institutionalRecords = catalog.filter((r) => r.authorityLevel === 'institutional');
  const centralRecords = catalog.filter((r) => r.authorityLevel === 'central');

  const recommendedPrimary =
    safeOwnership === 'campus_or_estate'
      ? 'institutional'
      : safeOwnership === 'highway_arterial'
        ? 'central'
        : safeIssue === 'escalation_or_rti'
          ? stateRecords.length > 0
            ? 'state'
            : 'central'
          : 'municipal';

  const tiers = [
    {
      level: 'municipal',
      label: AUTHORITY_LEVEL_LABELS.municipal,
      scopeNote: AUTHORITY_LEVEL_SCOPE_NOTES.municipal,
      isPrimary: recommendedPrimary === 'municipal',
      status:
        safeOwnership === 'campus_or_estate'
          ? 'not_applicable'
          : municipalRecords.length > 0
            ? 'available'
            : 'unavailable',
      unavailableMessage:
        municipalRecords.length === 0
          ? `No verified municipal portal is preloaded for "${state}". Confirm your local Urban Local Body or municipal corporation directly; never file in another city's portal.`
          : null,
      records: municipalRecords,
    },
    {
      level: 'institutional',
      label: AUTHORITY_LEVEL_LABELS.institutional,
      scopeNote: AUTHORITY_LEVEL_SCOPE_NOTES.institutional,
      isPrimary: recommendedPrimary === 'institutional',
      status: safeOwnership === 'campus_or_estate' ? 'operator_confirmation_required' : 'conditional',
      unavailableMessage:
        'Campus, railway, metro, port, or private-layout lights are managed by the facilities operator, not the municipal ward team.',
      records: institutionalRecords,
    },
    {
      level: 'district',
      label: AUTHORITY_LEVEL_LABELS.district,
      scopeNote: AUTHORITY_LEVEL_SCOPE_NOTES.district,
      isPrimary: false,
      status: 'unavailable',
      unavailableMessage:
        'District-specific Collectorate and Road Safety portals vary across districts and are marked unavailable here.',
      records: districtRecords,
    },
    {
      level: 'state',
      label: AUTHORITY_LEVEL_LABELS.state,
      scopeNote: AUTHORITY_LEVEL_SCOPE_NOTES.state,
      isPrimary: recommendedPrimary === 'state',
      status: stateRecords.length > 0 ? 'available' : 'unavailable',
      unavailableMessage:
        stateRecords.length === 0
          ? `No state-tier grievance portal is preloaded for "${state}". Confirm your State Urban Development or Chief Minister grievance portal directly.`
          : null,
      records: stateRecords,
    },
    {
      level: 'central',
      label: AUTHORITY_LEVEL_LABELS.central,
      scopeNote: AUTHORITY_LEVEL_SCOPE_NOTES.central,
      isPrimary: recommendedPrimary === 'central',
      status: 'available',
      unavailableMessage: null,
      records: centralRecords,
    },
  ];

  return {
    state,
    stateSupported,
    issueType: safeIssue,
    issueLabel: STREETLIGHT_ISSUE_LABELS[safeIssue],
    ownership: safeOwnership,
    recommendedPrimary,
    tiers,
  };
}

/**
 * Validates and normalizes timeline entries for a ward cell.
 */
export function validateTimelineEntries(entries, { nowMs = Date.now() } = {}) {
  if (!Array.isArray(entries) || entries.length > 100) {
    throw new Error('Use up to 100 events per ward cell.');
  }
  const nowIst = currentIstDateTime(nowMs);
  const seen = new Set();
  const normalized = [];

  for (const item of entries) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Each timeline event must be an object.');
    }
    const kind = TIMELINE_EVENT_KINDS.includes(item.kind) ? item.kind : LEGACY_KIND_TO_V2[item.kind];
    const category = STREETLIGHT_ISSUE_TYPES.includes(item.category)
      ? item.category
      : LEGACY_CATEGORY_TO_V2[item.category];
    const impact = ACCESSIBILITY_CONCERNS.includes(item.impact)
      ? item.impact
      : LEGACY_IMPACT_TO_V2[item.impact];
    const proof = EVIDENCE_ITEM_TYPES.includes(item.proof)
      ? item.proof
      : LEGACY_PROOF_TO_V2[item.proof];

    if (
      !isValidIstDateTime(item.date) ||
      item.date > nowIst ||
      !kind ||
      !category ||
      !impact ||
      !proof
    ) {
      throw new Error('Check event details and IST time. Future timestamps are not accepted.');
    }
    if (
      kind === 'official_repair_record_checked' &&
      !['municipal_status_record', 'signed_repair_update'].includes(proof)
    ) {
      throw new Error(
        'Select a municipal status record or signed official update to mark an official repair check; otherwise choose Repair reported.',
      );
    }
    const dedupKey = `${item.date}|${kind}`;
    if (seen.has(dedupKey)) {
      throw new Error('An event with this timestamp and type is already recorded. Edit the existing event.');
    }
    seen.add(dedupKey);
    normalized.push({
      date: item.date,
      kind,
      category,
      impact,
      proof,
      poleOrStretch: sanitizePlainText(item.poleOrStretch || '', { max: 80, multiline: false }),
    });
  }

  return normalized.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      TIMELINE_EVENT_KINDS.indexOf(a.kind) - TIMELINE_EVENT_KINDS.indexOf(b.kind),
  );
}

/**
 * Evaluates a ward cell's timeline: repeat outages, accessibility impact,
 * conflict detection, and verified-source-gated SLA elapsed time.
 */
export function evaluateWardSiteTimeline(
  entries,
  {
    bmcPoleTargetVerified = false,
    nowMs = Date.now(),
  } = {},
) {
  const outages = entries.filter((e) => e.kind === 'outage_observed');
  const outageDays = new Set(outages.map((e) => e.date.slice(0, 10))).size;
  const lastOutage = outages.at(-1);
  const complaint = entries.findLast((e) => e.kind === 'complaint_lodged');
  const repairRecord = entries.findLast((e) => e.kind === 'official_repair_record_checked');
  const lit = entries.findLast((e) => e.kind === 'lighting_observed_working');

  const restored = [repairRecord, lit]
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);

  const isRepeat = Boolean(restored && lastOutage && lastOutage.date > restored.date);
  const hasConflict = Boolean(lastOutage && restored && restored.date === lastOutage.date);
  const accessibilityImpacts = [
    ...new Set(entries.map((e) => e.impact).filter((impact) => impact && impact !== 'none')),
  ];

  let status = lastOutage ? 'Outage observed (unverified)' : 'Unchecked';
  let statusCode = lastOutage ? 'outage' : 'unchecked';
  let advice =
    outageDays > 1
      ? 'Outage observed on multiple dates. Ask the authority for a linked corridor inspection.'
      : 'Use the official municipal channel and keep your receipt privately.';

  if (complaint) {
    status = 'Reported by user (receipt recorded)';
    statusCode = 'reported';
    advice = 'Check status on the official municipal portal using your private complaint reference.';
  }
  if (entries.some((e) => e.kind === 'repair_reported' && (!complaint || e.date >= complaint.date))) {
    status = 'Repair claimed (unverified)';
    statusCode = 'repair_claimed';
    advice = 'Verify both the official closure status and night-time lighting separately.';
  }
  if (restored && (!complaint || restored.date >= complaint.date)) {
    const isResidentLit = lit && (!repairRecord || lit.date >= repairRecord.date);
    status = isResidentLit
      ? 'Lighting observed working (resident observation)'
      : 'Official repair record checked by user';
    statusCode = isResidentLit ? 'light_seen' : 'record_checked';
    advice = isResidentLit
      ? 'Lighting observed working. This is a resident observation, not a municipal verification.'
      : 'Official repair update noted. Confirm separately after dusk whether lighting stays working.';
  }
  if (isRepeat) {
    status = 'Repeat outage (after repair/working observation)';
    statusCode = 'repeat_outage';
    advice =
      'Darkness returned after a repair record or working-light observation. Ask for reinspection linked to the prior complaint receipt.';
  }
  if (hasConflict) {
    status = 'Conflict (same-time contradictory observations)';
    statusCode = 'conflict';
    advice = 'Outage and repair/working updates share the same timestamp. Verify or appeal the sequence.';
  }

  let clockText = 'No complaint receipt time recorded.';
  let elapsedMinutes = null;
  let slaStatus = 'not_applicable';

  if (complaint) {
    const documented = entries.find(
      (e) =>
        e.kind === 'official_repair_record_checked' &&
        e.category === complaint.category &&
        e.date >= complaint.date,
    );
    const endMs = documented ? parseIstTimestampMs(documented.date) : nowMs;
    elapsedMinutes = Math.max(0, Math.floor((endMs - parseIstTimestampMs(complaint.date)) / 60_000));
    const hours = Math.floor(elapsedMinutes / 60);
    const mins = elapsedMinutes % 60;
    clockText = `${hours} h ${mins} min from latest complaint to ${documented ? 'recorded repair time' : 'now'}.`;

    if (bmcPoleTargetVerified && complaint.category === 'broken_streetlight') {
      if (elapsedMinutes > 1440) {
        slaStatus = 'exceeds_reference';
        clockText += ' BMC 24-hour pole reference: interval exceeds reference (confirm directly with ward).';
      } else if (elapsedMinutes === 1440) {
        slaStatus = 'reference_reached';
        clockText += ' BMC 24-hour pole reference: reference reached (confirm directly with ward).';
      } else {
        slaStatus = 'within_reference';
        clockText += ' BMC 24-hour pole reference: within reference interval (confirm directly with ward).';
      }
    } else {
      slaStatus = 'no_verified_target';
      clockText += ' No current verified repair target applied.';
    }

    if (repairRecord && repairRecord.date >= complaint.date && !documented) {
      clockText += ' Note: recorded repair category differs from the complaint category; review records.';
    }
    if (isRepeat && lastOutage.date > complaint.date) {
      clockText += ' Note: this interval belongs to an earlier complaint before the repeat outage.';
    }
  }

  return {
    outageDays,
    status,
    statusCode,
    advice,
    clockText,
    elapsedMinutes,
    slaStatus,
    isRepeat,
    hasConflict,
    accessibilityImpacts,
  };
}

/**
 * Migrates a v1 ward draft (or partial draft) to schema v2.
 */
export function migrateDraftV1ToV2(v1Draft) {
  if (!v1Draft || typeof v1Draft !== 'object') {
    throw new Error('Cannot migrate empty draft.');
  }
  if (v1Draft.version === STREETLIGHT_DRAFT_SCHEMA_VERSION) {
    return normalizeDraft(v1Draft);
  }
  if (v1Draft.version !== 1) {
    throw new Error(`Unsupported draft schema version: ${v1Draft.version}`);
  }
  const state = LEGACY_AREA_TO_STATE[v1Draft.area] || (STREETLIGHT_SUPPORTED_STATES.includes(v1Draft.area) ? v1Draft.area : '');
  if (!state || !validateWardCode(v1Draft.ward) || !WARD_GRID_CELLS.includes(v1Draft.site)) {
    throw new Error('Invalid v1 draft scope (area, ward, or cell).');
  }
  const entries = validateTimelineEntries(v1Draft.entries || []);
  const noteCheck = scanSensitiveInput(v1Draft.note || '');
  if (!noteCheck.clean) {
    throw new Error('Draft note contains prohibited sensitive information.');
  }
  const firstEntry = entries[0];
  return {
    version: STREETLIGHT_DRAFT_SCHEMA_VERSION,
    migratedFromVersion: 1,
    state,
    municipality: state === 'Tamil Nadu' ? 'Greater Chennai Corporation' : state === 'Maharashtra' ? 'Brihanmumbai Municipal Corporation' : '',
    ward: v1Draft.ward.trim().toUpperCase(),
    site: v1Draft.site,
    issueType: firstEntry?.category || 'broken_streetlight',
    ownership: 'municipal_street',
    entries,
    checkedIds: [],
    note: sanitizePlainText(v1Draft.note || '', { max: 800 }),
    evidenceInventory: [],
    editedSummaryText: '',
    reviewedConfirmed: false,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Rolls back a v2 draft to v1 shape for backward compatibility with #4314 tools.
 */
export function rollbackDraftV2ToV1(v2Draft) {
  if (!v2Draft || typeof v2Draft !== 'object') {
    throw new Error('Cannot roll back empty draft.');
  }
  const area = STATE_TO_LEGACY_AREA[v2Draft.state];
  if (!area) {
    throw new Error(`Rollback to v1 only supports TN/MH areas; cannot map "${v2Draft.state}".`);
  }
  const entries = (v2Draft.entries || []).map((e) => ({
    date: e.date,
    kind: V2_KIND_TO_LEGACY[e.kind] || e.kind,
    category: e.category === 'dark_stretch' ? 'Dark stretch' : e.category === 'flickering_or_dim' ? 'Flickering or dim' : 'Streetlight pole repair',
    impact: V2_IMPACT_TO_LEGACY[e.impact] || 'Not recorded',
    proof: V2_PROOF_TO_LEGACY[e.proof] || 'No evidence recorded',
  }));
  return {
    version: 1,
    area,
    ward: v2Draft.ward,
    site: WARD_GRID_CELLS.includes(v2Draft.site) ? v2Draft.site : 'Centre',
    note: sanitizePlainText(v2Draft.note || '', { max: 800 }),
    entries,
  };
}

export function createEmptyDraft({
  state = 'Tamil Nadu',
  ward = '',
  site = 'Centre',
  issueType = 'broken_streetlight',
  ownership = 'municipal_street',
} = {}) {
  return {
    version: STREETLIGHT_DRAFT_SCHEMA_VERSION,
    state,
    municipality: '',
    ward,
    site,
    issueType,
    ownership,
    entries: [],
    checkedIds: [],
    note: 'Please verify the lighting at this public location and confirm the repair status and applicable service timeline.',
    evidenceInventory: [],
    editedSummaryText: '',
    reviewedConfirmed: false,
    updatedAt: null,
  };
}

export function normalizeDraft(rawDraft) {
  if (!rawDraft || typeof rawDraft !== 'object') {
    return createEmptyDraft();
  }
  if (rawDraft.version === 1) {
    return migrateDraftV1ToV2(rawDraft);
  }
  if (rawDraft.version !== STREETLIGHT_DRAFT_SCHEMA_VERSION) {
    throw new Error(`Unsupported draft schema version: ${rawDraft.version}`);
  }
  const state = STREETLIGHT_SUPPORTED_STATES.includes(rawDraft.state)
    ? rawDraft.state
    : 'All-India / Central';
  const ward = typeof rawDraft.ward === 'string' ? rawDraft.ward.trim().toUpperCase() : '';
  if (ward && !validateWardCode(ward)) {
    throw new Error('Invalid ward code.');
  }
  const site = WARD_GRID_CELLS.includes(rawDraft.site) ? rawDraft.site : 'Centre';
  const issueType = STREETLIGHT_ISSUE_TYPES.includes(rawDraft.issueType)
    ? rawDraft.issueType
    : 'broken_streetlight';
  const ownership = SITE_OWNERSHIP_OPTIONS.includes(rawDraft.ownership)
    ? rawDraft.ownership
    : 'municipal_street';
  const entries = Array.isArray(rawDraft.entries) ? validateTimelineEntries(rawDraft.entries) : [];
  const note = sanitizePlainText(rawDraft.note || '', { max: 800 });
  const noteCheck = scanSensitiveInput(note);
  if (!noteCheck.clean) {
    throw new Error('Draft note contains prohibited personal or credential information.');
  }
  const validChecklistIds = new Set(DEFAULT_CHECKLIST_TEMPLATE.map((c) => c.id));
  const checkedIds = Array.isArray(rawDraft.checkedIds)
    ? [...new Set(rawDraft.checkedIds.filter((id) => validChecklistIds.has(id)))]
    : [];
  const evidenceInventory = Array.isArray(rawDraft.evidenceInventory)
    ? rawDraft.evidenceInventory.slice(0, 8).map((ev) => ({
        id: sanitizePlainText(ev?.id || '', { max: 64, multiline: false }),
        name: sanitizePlainText(ev?.name || 'evidence', { max: 120, multiline: false }),
        mimeType: sanitizePlainText(ev?.mimeType || '', { max: 64, multiline: false }),
        sizeBytes: Number.isFinite(ev?.sizeBytes) ? ev.sizeBytes : 0,
        metadataStripped: Boolean(ev?.metadataStripped),
        note: sanitizePlainText(ev?.note || '', { max: 160, multiline: false }),
      }))
    : [];

  return {
    version: STREETLIGHT_DRAFT_SCHEMA_VERSION,
    state,
    municipality: sanitizePlainText(rawDraft.municipality || '', { max: 120, multiline: false }),
    ward,
    site,
    issueType,
    ownership,
    entries,
    checkedIds,
    note,
    evidenceInventory,
    editedSummaryText: sanitizePlainText(rawDraft.editedSummaryText || '', { max: 6000 }),
    reviewedConfirmed: Boolean(rawDraft.reviewedConfirmed),
    updatedAt: typeof rawDraft.updatedAt === 'string' ? rawDraft.updatedAt : null,
  };
}

/**
 * Formats an authoritative citation line preserving provenance and freshness status.
 */
export function formatSourceCitation(record) {
  const pub = record?.source?.publicationDate ? `Published ${record.source.publicationDate}` : 'Publication date unavailable';
  const checked = `Checked ${record?.source?.lastVerifiedDate || 'date unavailable'}`;
  const stateLabel = record?.freshness?.label || record?.verificationStatus || 'Unverified';
  return [
    record.id,
    record.source?.title || record.title,
    record.source?.issuingAuthority || 'Authority unavailable',
    record.source?.jurisdiction || record.jurisdiction?.state || 'Jurisdiction unspecified',
    record.source?.url || 'No URL',
    pub,
    checked,
    stateLabel,
  ].join(' · ');
}

/**
 * Generates an editable structured summary preserving issue category, dates,
 * evidence inventory, accessibility concerns, and official references.
 */
export function generateStructuredSummary({
  draft,
  timelineEvaluation,
  officialRecords = [],
  generatedDate = currentUtcDate(),
} = {}) {
  const safeDraft = normalizeDraft(draft);
  const evaluation = timelineEvaluation || evaluateWardSiteTimeline(safeDraft.entries);
  const accessibilityLabels =
    evaluation.accessibilityImpacts.length > 0
      ? evaluation.accessibilityImpacts.map((k) => ACCESSIBILITY_CONCERN_LABELS[k] || k).join(', ')
      : 'None recorded';

  const eventLines =
    safeDraft.entries.length > 0
      ? safeDraft.entries.map(
          (e) =>
            `- ${e.date} IST | ${TIMELINE_EVENT_LABELS[e.kind] || e.kind} | ${STREETLIGHT_ISSUE_LABELS[e.category] || e.category} | Access: ${ACCESSIBILITY_CONCERN_LABELS[e.impact] || e.impact} | Proof: ${EVIDENCE_ITEM_LABELS[e.proof] || e.proof}`,
        )
      : ['- No timeline events recorded yet.'];

  const evidenceLines =
    safeDraft.evidenceInventory.length > 0
      ? safeDraft.evidenceInventory.map(
          (ev) =>
            `- ${ev.name} (${ev.mimeType || 'file'}, ${ev.sizeBytes} B, metadata stripped: ${ev.metadataStripped ? 'yes' : 'no — verify before sharing'})`,
        )
      : ['- No local attachment metadata logged.'];

  const refLines =
    officialRecords.length > 0
      ? officialRecords.map((r) => `- ${formatSourceCitation(r)}`)
      : ['- No preloaded official authority records matched this selection. Confirm destination independently.'];

  return [
    `STREETLIGHT FAILURE & FOLLOW-UP PREPARATION SUMMARY (USER-GENERATED, UNVERIFIED)`,
    `Generated: ${generatedDate} (all timeline entries in IST)`,
    `Jurisdiction: ${safeDraft.state}${safeDraft.municipality ? ` · ${safeDraft.municipality}` : ''} | Ward: ${safeDraft.ward || 'Not entered'} | Cell: ${safeDraft.site}`,
    `Issue Category: ${STREETLIGHT_ISSUE_LABELS[safeDraft.issueType] || safeDraft.issueType}`,
    `Accessibility Concerns: ${accessibilityLabels}`,
    `Current Follow-Up State: ${evaluation.status} (${evaluation.outageDays} outage observation day(s))`,
    `Service-Level Comparison: ${evaluation.clockText}`,
    '',
    'CHRONOLOGY (USER OBSERVATIONS vs CHECKED OFFICIAL RECORDS):',
    ...eventLines,
    '',
    'PRIVATE EVIDENCE INVENTORY (STAYED LOCAL ON DEVICE):',
    ...evidenceLines,
    '',
    'CHECKLIST COMPLETION:',
    `- ${safeDraft.checkedIds.length} of ${DEFAULT_CHECKLIST_TEMPLATE.length} checklist items checked`,
    '',
    'USER FOLLOW-UP NOTE:',
    safeDraft.note || 'None',
    '',
    'OFFICIAL SOURCES & FRESHNESS CONTEXT (PRESERVED):',
    ...refLines,
    '',
    `NOTICE: ${PRIVACY_AND_BOUNDARY_NOTICES.noSubmissionClaim}`,
  ].join('\n');
}

/**
 * Validates public correction or automated-classification appeal payloads.
 */
export function validateCorrectionOrAppealPayload(payload, catalog = STREETLIGHT_SOURCE_CATALOG) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Payload must be an object.' };
  }
  const recordId = String(payload.recordId || '').trim();
  const reason = String(payload.reason || '').trim();
  const target = String(payload.target || 'source_record').trim();
  const details = sanitizePlainText(payload.details || '', { max: 500 });

  const source = catalog.find((r) => r.id === recordId);
  if (!source) {
    return { valid: false, error: 'Unknown source record identifier.' };
  }
  if (!CORRECTION_REASONS.includes(reason)) {
    return { valid: false, error: 'Select an approved correction or appeal reason.' };
  }
  if (!APPEAL_TARGETS.includes(target)) {
    return { valid: false, error: 'Select a valid correction or appeal target.' };
  }
  const pii = scanSensitiveInput(details);
  if (!pii.clean) {
    return {
      valid: false,
      error: 'Remove personal identifiers, phone numbers, emails, Aadhaar, or credentials from details.',
    };
  }
  if (target !== 'source_record' && details.length < 12) {
    return {
      valid: false,
      error: 'Provide a short non-personal explanation (at least 12 characters) for classification appeals.',
    };
  }
  const expectedRevision =
    payload.expectedRevision === undefined ? null : Number(payload.expectedRevision);
  if (expectedRevision !== null && (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0)) {
    return { valid: false, error: 'Invalid expectedRevision.' };
  }

  return {
    valid: true,
    value: {
      recordId,
      reason,
      target,
      details,
      expectedRevision,
      source,
    },
  };
}

/**
 * Computes field-level diff (`who / whatChanged / when / reason`) for audit logs.
 */
export function computeFieldDiff(beforeObj = {}, afterObj = {}) {
  const keys = new Set([...Object.keys(beforeObj || {}), ...Object.keys(afterObj || {})]);
  const changes = [];
  for (const key of keys) {
    const beforeVal = beforeObj?.[key] ?? null;
    const afterVal = afterObj?.[key] ?? null;
    if (JSON.stringify(beforeVal) !== JSON.stringify(afterVal)) {
      changes.push({ field: key, before: beforeVal, after: afterVal });
    }
  }
  return changes;
}

/**
 * Validates maintainer review transition and optional corrected fields.
 */
export function validateReviewTransition(payload, currentReview, sourceRecord) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Invalid review request payload.' };
  }
  const action = String(payload.action || '').trim();
  const reason = sanitizePlainText(payload.reason || '', { max: 240, multiline: false });
  const expectedRevision = Number(payload.expectedRevision);

  if (!REVIEW_ACTIONS.includes(action)) {
    return { valid: false, error: `Invalid review action "${action}".` };
  }
  if (!reason) {
    return { valid: false, error: 'An audit reason is required for maintainer actions.' };
  }
  if (!scanSensitiveInput(reason).clean) {
    return { valid: false, error: 'Audit reason must not contain personal data or credentials.' };
  }
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    return { valid: false, error: 'Invalid expectedRevision.' };
  }
  if (currentReview && currentReview.revision !== expectedRevision) {
    return { valid: false, conflict: true, error: 'Record was updated by another maintainer. Refresh and retry.' };
  }
  if (currentReview?.state === 'retired' && action !== 'reopen') {
    return { valid: false, conflict: true, error: 'Retired records must be reopened before other actions.' };
  }

  const nextStateMap = {
    approve: 'approved',
    revise: 'revise',
    reject: 'rejected',
    retire: 'retired',
    reopen: 'pending',
  };

  const nextCorrectedFields = { ...(currentReview?.correctedFields || {}) };
  if (payload.correctedFields && typeof payload.correctedFields === 'object') {
    if (typeof payload.correctedFields.url === 'string' && payload.correctedFields.url.trim()) {
      const check = validateSafeOfficialUrl(payload.correctedFields.url, sourceRecord?.jurisdiction?.state);
      if (!check.ok) return { valid: false, error: check.reason };
      nextCorrectedFields.url = check.url;
    }
    if (
      typeof payload.correctedFields.officialRequirement === 'string' &&
      payload.correctedFields.officialRequirement.trim()
    ) {
      const cleaned = sanitizePlainText(payload.correctedFields.officialRequirement, { max: 1200 });
      if (!scanSensitiveInput(cleaned).clean) {
        return { valid: false, error: 'Corrected official requirement must not contain personal details.' };
      }
      nextCorrectedFields.officialRequirement = cleaned;
    }
  }

  return {
    valid: true,
    nextState: nextStateMap[action],
    reason,
    correctedFields: nextCorrectedFields,
    action,
    nextRevision: (currentReview?.revision ?? 0) + 1,
    correctionReceiptCode:
      typeof payload.correctionReceiptCode === 'string' ? payload.correctionReceiptCode.trim() : null,
  };
}

export function validateCorrectionResolution(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Invalid resolution payload.' };
  }
  const receiptCode = String(payload.receiptCode || '').trim();
  const resolution = String(payload.resolution || '').trim();
  const reason = sanitizePlainText(payload.reason || '', { max: 240, multiline: false });
  if (!/^STL-COR-[A-F0-9]{4}-[A-F0-9]{4}$/.test(receiptCode)) {
    return { valid: false, error: 'Invalid correction/appeal receipt code.' };
  }
  if (!['resolved', 'dismissed', 'escalated'].includes(resolution)) {
    return { valid: false, error: 'Invalid resolution status.' };
  }
  if (!reason) {
    return { valid: false, error: 'A maintainer resolution note is required.' };
  }
  if (!scanSensitiveInput(reason).clean) {
    return { valid: false, error: 'Resolution note must not contain personal identifiers.' };
  }
  return { valid: true, receiptCode, resolution, reason };
}

export { MODERATION_STATES };

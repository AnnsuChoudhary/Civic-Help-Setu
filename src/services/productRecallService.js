/**
 * Domain service for Consumer Product Recall and Unsafe Goods Public Alert Aggregator (#3823).
 *
 * Guarantees:
 * - Reusable normalized models for authority, geography, category, status, and effective dates.
 * - Traceability: every official record tracks URL, publication date, verification date, and supersession history.
 * - Non-inference: never invents legal conclusions, entitlements, fees, deadlines, or safety clearance
 *   from incomplete, stale, conflicting, or unverified records.
 * - Strict separation between official regulator/manufacturer records and unverified user observations.
 * - Human review workflow with immutable audit history for corrections, conflicts, extracted clauses,
 *   and sensitive submissions.
 * - Zero credentials / zero unnecessary PII: blocks passwords, tokens, Aadhaar/PAN, phone, email, and bank details.
 */

import {
  HAZARD_SEVERITIES,
  HUMAN_REVIEW_CATEGORIES,
  HUMAN_REVIEW_DECISIONS,
  PRODUCT_CATEGORIES,
  RECALL_AUTHORITIES,
  RECALL_RECORD_ORIGINS,
  RECALL_STATUSES,
  REMEDY_TYPES,
  USER_JOURNEY_STEPS,
} from '../data/productRecallFixtures.js';
import { PRODUCT_RECALL_RECORDS, reviewedNotices } from '../data/productRecallNotices.js';
import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import {
  getApplicabilityLabel,
  getApplicabilityLevel,
  matchesJurisdiction,
  normalizeJurisdiction,
} from './jurisdictionService.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { isSensitiveShareText, normalizeText } from '../utils/searchParams.js';

export const DEFAULT_RECALL_MAX_AGE_DAYS = 180;
export const MAX_EVIDENCE_NOTE_LENGTH = 600;
export const MAX_OBSERVATION_LENGTH = 500;
export const MAX_REVIEW_RATIONALE_LENGTH = 400;

const DAY_MS = 86400000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const EXTRA_SENSITIVE_PATTERNS = Object.freeze([
  {
    code: 'credential_or_token',
    label: 'password, secret, API key, or auth token',
    regex:
      /(?:\beyJ[A-Za-z0-9_-]{6,}|\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]+|\bAIza[0-9A-Za-z_-]{16,}|\bBearer\s+[A-Za-z0-9._~+/=-]+|\b(?:password|passcode|otp|pin|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*\S+)/i,
  },
  {
    code: 'bank_or_upi_detail',
    label: 'UPI ID or bank account / IFSC detail',
    regex:
      /(?:\b[a-zA-Z0-9._-]{2,}@(?:oksbi|okaxis|okicici|okhdfcbank|ybl|paytm|upi|ibl|axl)\b|\b(?:account\s*(?:no|number)|ifsc)\s*[:=#-]?\s*[A-Z0-9]{6,18}\b)/i,
  },
]);

function parseIsoDateUtcMs(isoDate) {
  if (typeof isoDate !== 'string' || !ISO_DATE_RE.test(isoDate)) return null;
  const parsed = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10) === isoDate ? parsed : null;
}

function cleanCodeToken(value) {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/\s+/g, '') : '';
}

/**
 * Checks whether user-entered text contains credentials, tokens, bank/UPI info, or personal identifiers.
 */
export function checkRecallPrivacyBoundary(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return { blocked: false, reasons: [] };

  const reasons = [];
  if (isSensitiveShareText(text)) {
    reasons.push('personal identifier (phone, email, Aadhaar, PAN, or reference ID)');
  }
  const minimized = minimizeForExternal(text);
  if (minimized.includes('[REDACTED_SECRET]') || minimized.includes('[REDACTED_')) {
    reasons.push('redacted secret or personal identifier pattern');
  }
  for (const rule of EXTRA_SENSITIVE_PATTERNS) {
    if (rule.regex.test(text)) {
      reasons.push(rule.label);
    }
  }
  return {
    blocked: reasons.length > 0,
    reasons: [...new Set(reasons)],
  };
}

/**
 * Reusable Authority Model normalizer.
 */
export function normalizeAuthorityModel(record) {
  const authDef = record?.authorityId ? RECALL_AUTHORITIES[record.authorityId] : null;
  const officialUrl = safeHttpUrl(record?.officialSourceUrl || authDef?.officialPortalUrl || '');
  return {
    authorityId: authDef?.id || sanitizePlainText(record?.authorityId || 'unknown', { max: 40, multiline: false }),
    shortCode: authDef?.shortCode || 'UNSPECIFIED',
    authorityName: sanitizePlainText(record?.authorityName || authDef?.name || 'Unspecified Authority', {
      max: 140,
      multiline: false,
    }),
    authorityType: authDef?.authorityType || 'unknown',
    officialPortalUrl: officialUrl,
    helpline: authDef?.helpline || null,
  };
}

/**
 * Reusable Geography Model normalizer (delegates to shared jurisdictionService).
 */
export function normalizeGeographyModel(record) {
  const normalized = normalizeJurisdiction(record?.jurisdiction);
  const level = getApplicabilityLevel(record);
  const label = getApplicabilityLabel(record);
  return {
    level,
    label,
    isUnknown: level === 'unknown',
    jurisdiction: normalized,
  };
}

/**
 * Reusable Category Model normalizer.
 */
export function normalizeCategoryModel(categoryId) {
  const found = PRODUCT_CATEGORIES.find((c) => c.id === categoryId);
  if (found) return { ...found, isKnown: true };
  return {
    id: 'unspecified',
    label: 'Unspecified Product Category',
    plainLabel: 'Category not specified',
    isKnown: false,
  };
}

/**
 * Reusable Effective Dates & Provenance Dates Model normalizer.
 * Never fabricates missing dates.
 */
export function normalizeEffectiveDatesModel(record) {
  const publicationDate = parseIsoDateUtcMs(record?.publicationDate) !== null ? record.publicationDate : null;
  const verificationDate = parseIsoDateUtcMs(record?.verificationDate) !== null ? record.verificationDate : null;
  const effectiveFrom = parseIsoDateUtcMs(record?.effectiveFrom) !== null ? record.effectiveFrom : null;
  const effectiveTo = parseIsoDateUtcMs(record?.effectiveTo) !== null ? record.effectiveTo : null;

  return {
    publicationDate,
    verificationDate,
    effectiveFrom,
    effectiveTo,
    hasMissingPublicationDate: publicationDate === null,
    hasMissingVerificationDate: verificationDate === null,
    hasOpenOrUnspecifiedEndDate: effectiveTo === null,
  };
}

/**
 * Evaluates a recall record's verification status, freshness, missing disclosures, and conflicts.
 */
export function evaluateRecallVerificationAndProvenance(
  record,
  nowMs = Date.now(),
  maxAgeDays = DEFAULT_RECALL_MAX_AGE_DAYS
) {
  if (!record || typeof record !== 'object') {
    return {
      effectiveStatus: 'unavailable',
      isStale: true,
      isIncomplete: true,
      hasConflicts: false,
      isOfficialSourceTraceable: false,
      canRelyOnBatchCompleteness: false,
      sourceAgeDays: null,
      missingFields: ['record'],
      conflicts: [],
      statusMessage: 'Recall record metadata is missing or unreadable.',
      noInferredLegalClaims: true,
    };
  }

  const rawStatus = RECALL_STATUSES.includes(record.status) ? record.status : 'awaiting_verification';
  const officialUrl = safeHttpUrl(record.officialSourceUrl);
  const dates = normalizeEffectiveDatesModel(record);
  const geography = normalizeGeographyModel(record);
  const verifiedMs = dates.verificationDate ? parseIsoDateUtcMs(dates.verificationDate) : null;
  const sourceAgeDays = verifiedMs !== null ? Math.floor((nowMs - verifiedMs) / DAY_MS) : null;
  const isFutureVerified = sourceAgeDays !== null && sourceAgeDays < -1;
  const isStale = sourceAgeDays === null || isFutureVerified || sourceAgeDays > maxAgeDays;

  const hasBatchScope =
    (Array.isArray(record.batchNumbers) && record.batchNumbers.length > 0) ||
    (Array.isArray(record.batchRanges) && record.batchRanges.length > 0);
  const hasModelScope = Array.isArray(record.modelNumbers) && record.modelNumbers.length > 0;
  const conflicts = Array.isArray(record.conflicts) ? record.conflicts : [];
  const hasConflicts = conflicts.length > 0 || rawStatus === 'conflicting_notice';

  const missingFields = [];
  if (!officialUrl) missingFields.push('officialSourceUrl');
  if (dates.hasMissingPublicationDate) missingFields.push('publicationDate');
  if (dates.hasMissingVerificationDate) missingFields.push('verificationDate');
  if (geography.isUnknown) missingFields.push('jurisdiction');
  if (!hasBatchScope) missingFields.push('batchNumbers');
  if (!hasModelScope) missingFields.push('modelNumbers');
  if (!record.remedyDeadlineNote && !dates.effectiveTo) missingFields.push('remedyDeadline');
  if (!record.feeOrCompensationNote) missingFields.push('feeOrCompensationTerms');

  let effectiveStatus = rawStatus;
  if (record.supersededById && rawStatus !== 'superseded') {
    effectiveStatus = 'superseded';
  } else if (hasConflicts) {
    effectiveStatus = 'conflicting_notice';
  } else if (!officialUrl && rawStatus !== 'awaiting_verification') {
    effectiveStatus = 'unavailable';
  } else if (rawStatus === 'active_recall' && verifiedMs === null) {
    effectiveStatus = 'awaiting_verification';
  }

  const isOfficialSourceTraceable = Boolean(officialUrl && dates.publicationDate && dates.verificationDate);
  const isIncomplete =
    !officialUrl ||
    dates.hasMissingPublicationDate ||
    dates.hasMissingVerificationDate ||
    geography.isUnknown ||
    !hasBatchScope ||
    !hasModelScope;

  const canRelyOnBatchCompleteness =
    !isIncomplete &&
    !isStale &&
    !hasConflicts &&
    ['active_recall', 'amended', 'published_notice'].includes(effectiveStatus);

  let statusMessage;
  if (effectiveStatus === 'superseded') {
    statusMessage = `This notice was superseded${record.supersededById ? ` by ${record.supersededById}` : ''}. Open the newer notice for current affected batches.`;
  } else if (effectiveStatus === 'conflicting_notice') {
    statusMessage =
      'Sources disagree on affected batches or remedy instructions. Conflict is flagged for human review; follow the stricter caution until resolved.';
  } else if (effectiveStatus === 'awaiting_verification') {
    statusMessage =
      'Awaiting official-source verification. Missing URL, jurisdiction, or dated confirmation; do not treat as complete.';
  } else if (effectiveStatus === 'unavailable') {
    statusMessage = 'Official source URL is unavailable or invalid. Verify directly on regulator portals.';
  } else if (isStale) {
    statusMessage =
      sourceAgeDays === null
        ? 'Verification date is missing or invalid; re-verify against the official source.'
        : `Last verified ${sourceAgeDays} days ago (exceeds ${maxAgeDays}-day freshness window). Re-check the dated official URL for amendments or closure.`;
  } else if (effectiveStatus === 'published_notice') {
    statusMessage = 'Published notice. Check the issuer for current programme status.';
  } else if (effectiveStatus === 'amended') {
    statusMessage = `Amended official notice verified on ${dates.verificationDate} (includes supersession/amendment history).`;
  } else if (effectiveStatus === 'closed_resolved') {
    statusMessage = `Marked closed/resolved in official notice verified on ${dates.verificationDate}.`;
  } else {
    statusMessage = `Active official notice verified on ${dates.verificationDate}.`;
  }

  return {
    effectiveStatus,
    isStale,
    isIncomplete,
    hasConflicts,
    isOfficialSourceTraceable,
    canRelyOnBatchCompleteness,
    sourceAgeDays,
    missingFields,
    conflicts,
    statusMessage,
    noInferredLegalClaims: true,
  };
}

/**
 * Normalizes a recall record into a full reusable model combining authority,
 * geography, category, dates, and evaluation metadata.
 */
export function normalizeRecallRecord(rawRecord, nowMs = Date.now()) {
  const authority = normalizeAuthorityModel(rawRecord);
  const geography = normalizeGeographyModel(rawRecord);
  const category = normalizeCategoryModel(rawRecord?.category);
  const dates = normalizeEffectiveDatesModel(rawRecord);
  const evaluation = evaluateRecallVerificationAndProvenance(rawRecord, nowMs);
  const severity = HAZARD_SEVERITIES.includes(rawRecord?.hazardSeverity)
    ? rawRecord.hazardSeverity
    : 'unspecified';
  const remedyType = REMEDY_TYPES.includes(rawRecord?.remedyType)
    ? rawRecord.remedyType
    : 'not_specified';

  return {
    ...rawRecord,
    recordOrigin: rawRecord?.recordOrigin || RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR,
    authority,
    geography,
    categoryModel: category,
    dates,
    severity,
    remedyType,
    evaluation,
    officialSourceUrl: safeHttpUrl(rawRecord?.officialSourceUrl),
  };
}

function matchesBatchRange(batchToken, range) {
  if (!range || typeof range.prefix !== 'string') return false;
  const prefix = cleanCodeToken(range.prefix);
  if (!batchToken.startsWith(prefix)) return false;
  const suffix = batchToken.slice(prefix.length);
  if (!/^\d+$/.test(suffix)) return false;
  const numeric = Number.parseInt(suffix, 10);
  return numeric >= Number(range.start) && numeric <= Number(range.end);
}

/**
 * Matches user-provided model and/or batch code against a recall record.
 * Never returns a false "safe" clearance when official batch data is stale,
 * missing, conflicting, or unverified.
 */
export function matchProductModelAndBatch(record, queryInput = {}, nowMs = Date.now()) {
  const modelToken = cleanCodeToken(queryInput.modelQuery);
  const batchToken = cleanCodeToken(queryInput.batchQuery);
  const evaluation = evaluateRecallVerificationAndProvenance(record, nowMs);

  if (!modelToken && !batchToken) {
    return {
      matchOutcome: 'no_query_entered',
      matched: false,
      uncertain: true,
      summary: 'Enter a model/SKU or batch/lot code printed on the product label to compare.',
      matchedModel: null,
      matchedBatch: null,
    };
  }

  const models = Array.isArray(record?.modelNumbers) ? record.modelNumbers.map(cleanCodeToken) : [];
  const batches = Array.isArray(record?.batchNumbers) ? record.batchNumbers.map(cleanCodeToken) : [];
  const ranges = Array.isArray(record?.batchRanges) ? record.batchRanges : [];

  const modelMatched = modelToken
    ? models.find((m) => m === modelToken) || null
    : null;

  let batchMatched = null;
  if (batchToken) {
    batchMatched = batches.find((b) => b === batchToken) || null;
    if (!batchMatched) {
      const rangeHit = ranges.find((r) => matchesBatchRange(batchToken, r));
      if (rangeHit) {
        batchMatched = `${batchToken} (in range ${rangeHit.prefix}${rangeHit.start}..${rangeHit.end})`;
      }
    }
  }

  if (record?.brand && queryInput.brand && queryInput.brand !== 'All' &&
      cleanCodeToken(queryInput.brand) !== cleanCodeToken(record.brand)) {
    return {
      matchOutcome: 'brand_mismatch', matched: false, uncertain: true,
      summary: 'The brand differs. Check the product label and the issuer’s notice.',
      matchedModel: null, matchedBatch: null,
    };
  }

  if (evaluation.effectiveStatus === 'superseded' && (modelMatched || batchMatched)) {
    return {
      matchOutcome: 'superseded_notice_match',
      matched: true,
      uncertain: true,
      summary: `Matches an older superseded notice. Open replacement notice ${record.supersededById || ''} to verify the updated batch list.`,
      matchedModel: modelMatched,
      matchedBatch: batchMatched,
    };
  }

  if (evaluation.hasConflicts && (modelMatched || batchMatched)) {
    return {
      matchOutcome: 'conflicting_match_caution',
      matched: true,
      uncertain: true,
      summary:
        'Matches a notice with conflicting regulator vs. manufacturer claims. Treat as potentially affected until human review resolves the conflict.',
      matchedModel: modelMatched,
      matchedBatch: batchMatched,
    };
  }

  if (!evaluation.canRelyOnBatchCompleteness) {
    return {
      matchOutcome: 'uncertain_incomplete_record',
      matched: Boolean(modelMatched || batchMatched),
      uncertain: true,
      summary:
        (batchMatched ? 'Lot code appears in the notice. ' : modelMatched ? 'Model appears in the notice. ' : '') +
        'The identifiers or notice status are incomplete, stale or unverified. Confirm with the issuer. This is not a safety clearance.',
      matchedModel: modelMatched,
      matchedBatch: batchMatched,
    };
  }

  if (modelMatched && batchMatched && record.brand && (!queryInput.brand || queryInput.brand === 'All')) {
    return {
      matchOutcome: 'verify_brand', matched: true, uncertain: true,
      summary: 'Both codes appear together. Select the brand on your label and confirm with the issuer.',
      matchedModel: modelMatched, matchedBatch: batchMatched,
    };
  }

  if (modelMatched && batchMatched) {
    return {
      matchOutcome: 'exact_match',
      matched: true,
      uncertain: false,
      summary: `Model ${modelMatched} and batch ${batchMatched} appear together in ${record.noticeReference || record.id}. Check the official source for instructions and updates.`,
      matchedModel: modelMatched,
      matchedBatch: batchMatched,
    };
  }

  if (batchMatched) {
    return {
      matchOutcome: 'batch_match',
      matched: true,
      uncertain: true,
      summary: modelToken
        ? `Batch ${batchMatched} matches this notice, though the entered model (${modelToken}) did not match listed models (${models.join(', ') || 'none'}). Double-check the product label.`
        : `Batch ${batchMatched} appears in ${record.noticeReference || record.id}. Verify the model before drawing conclusions.`,
      matchedModel: modelMatched,
      matchedBatch: batchMatched,
    };
  }

  if (modelMatched) {
    return {
      matchOutcome: 'model_match_verify_batch',
      matched: true,
      uncertain: true,
      summary: batchToken
        ? `Model ${modelMatched} matches, but batch "${batchToken}" is not in the listed batch range. Verify label spelling and check amended notices before assuming exclusion.`
        : `Model ${modelMatched} matches this recall. Enter or inspect the batch/lot code on the product label to narrow down.`,
      matchedModel: modelMatched,
      matchedBatch: null,
    };
  }

  return {
    matchOutcome: 'no_listed_match',
    matched: false,
    uncertain: true,
    summary:
      'Entered model/batch does not match the codes listed in this dated notice. This is not a safety guarantee if labels are worn or other notices exist.',
    matchedModel: null,
    matchedBatch: null,
  };
}

/**
 * Detects duplicate recall notices across regulator and manufacturer records
 * using `canonicalGroupId` or product+model fingerprint.
 */
export function detectDuplicateRecallRecords(records = []) {
  const groupsMap = new Map();

  for (const rec of records) {
    if (!rec || typeof rec !== 'object') continue;
    const modelsKey = Array.isArray(rec.modelNumbers)
      ? [...rec.modelNumbers].map(cleanCodeToken).sort().join(',')
      : '';
    const fallbackKey = `${normalizeText(rec.productName || '')}|${modelsKey}`;
    const groupKey = rec.canonicalGroupId || fallbackKey;

    if (!groupsMap.has(groupKey)) {
      groupsMap.set(groupKey, []);
    }
    groupsMap.get(groupKey).push(rec);
  }

  const groups = [];
  const duplicateRecordIds = new Set();
  const recordGroupMeta = {};

  for (const [groupKey, members] of groupsMap.entries()) {
    // Only treat same-status or non-superseded parallel notices as duplicates;
    // superseded -> amended is a supersession chain, not a duplicate.
    const activeParallel = members.filter((m) => m.status !== 'superseded');
    const sorted = [...(activeParallel.length > 0 ? activeParallel : members)].sort((a, b) => {
      const originScore = (r) => (r.recordOrigin === RECALL_RECORD_ORIGINS.OFFICIAL_REGULATOR ? 0 : 1);
      const statusScore = (r) => (r.status === 'amended' ? 0 : r.status === 'active_recall' ? 1 : 2);
      return originScore(a) - originScore(b) || statusScore(a) - statusScore(b);
    });

    const primary = sorted[0];
    const parallelDuplicates = activeParallel.filter((m) => m.id !== primary?.id);
    if (parallelDuplicates.length > 0) {
      parallelDuplicates.forEach((d) => duplicateRecordIds.add(d.id));
    }

    members.forEach((m) => {
      recordGroupMeta[m.id] = {
        groupKey,
        primaryRecordId: primary?.id || m.id,
        isDuplicateCopy: parallelDuplicates.some((d) => d.id === m.id),
        siblingCount: activeParallel.length,
        siblingIds: activeParallel.map((x) => x.id),
      };
    });

    groups.push({
      groupKey,
      primaryRecordId: primary?.id || null,
      memberIds: members.map((m) => m.id),
      duplicateCopyIds: parallelDuplicates.map((d) => d.id),
    });
  }

  return {
    groups,
    duplicateRecordIds: [...duplicateRecordIds],
    recordGroupMeta,
  };
}

/**
 * Resolves chronological supersession & amendment chain for a notice.
 */
export function resolveSupersessionChain(recordId, records = PRODUCT_RECALL_RECORDS) {
  const byId = new Map((records || []).map((r) => [r.id, r]));
  const start = byId.get(recordId);
  if (!start) {
    return {
      chain: [],
      latestRecordId: null,
      isSuperseded: false,
      historyEvents: [],
    };
  }

  // Walk backward to earliest predecessor
  const visited = new Set([start.id]);
  let head = start;
  while (head.supersedesId && byId.has(head.supersedesId) && !visited.has(head.supersedesId)) {
    head = byId.get(head.supersedesId);
    visited.add(head.id);
  }

  // Walk forward to latest replacement
  const chain = [head];
  const forwardVisited = new Set([head.id]);
  let cursor = head;
  while (cursor.supersededById && byId.has(cursor.supersededById) && !forwardVisited.has(cursor.supersededById)) {
    cursor = byId.get(cursor.supersededById);
    forwardVisited.add(cursor.id);
    chain.push(cursor);
  }

  const latest = chain[chain.length - 1];
  const historyEvents = [];
  const seenEvents = new Set();

  for (const node of chain) {
    const events = Array.isArray(node.supersessionHistory) ? node.supersessionHistory : [];
    for (const ev of events) {
      const key = `${ev.date}|${ev.eventType}|${ev.summary}`;
      if (!seenEvents.has(key)) {
        seenEvents.add(key);
        historyEvents.push({
          ...ev,
          noticeId: node.id,
          noticeReference: node.noticeReference,
        });
      }
    }
  }

  historyEvents.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  return {
    chain: chain.map((c) => ({
      id: c.id,
      noticeReference: c.noticeReference,
      status: c.status,
      publicationDate: c.publicationDate,
      verificationDate: c.verificationDate,
    })),
    latestRecordId: latest?.id || start.id,
    isSuperseded: Boolean(start.supersededById) || start.status === 'superseded',
    historyEvents,
  };
}

/**
 * Builds a plain-language hazard action summary with explicit uncertainty & missing disclosures.
 */
export function buildHazardActionSummary(record, matchResult = null, plainLanguage = false, nowMs = Date.now()) {
  const normalized = normalizeRecallRecord(record, nowMs);
  const ev = normalized.evaluation;

  const missingDisclosures = [];
  if (ev.missingFields.includes('remedyDeadline')) {
    missingDisclosures.push('Return/remedy deadline: Not specified in dated notice (do not assume an expiry date).');
  }
  if (ev.missingFields.includes('feeOrCompensationTerms')) {
    missingDisclosures.push('Fee or compensation terms: Not specified in dated notice.');
  }
  if (ev.missingFields.includes('batchNumbers')) {
    missingDisclosures.push('Exact batch/lot numbers: Missing from record.');
  }
  if (ev.missingFields.includes('jurisdiction')) {
    missingDisclosures.push('Geographic applicability: Unverified (not assumed to be nationwide).');
  }
  if (ev.missingFields.includes('officialSourceUrl')) {
    missingDisclosures.push('Official source URL: Missing — awaiting verification.');
  }

  const uncertaintyNotices = [];
  if (ev.isStale) {
    uncertaintyNotices.push(
      `Verification age exceeds ${DEFAULT_RECALL_MAX_AGE_DAYS} days (or verification date is missing). Re-check the official source before acting.`
    );
  }
  if (ev.hasConflicts) {
    uncertaintyNotices.push('Regulator and manufacturer claims conflict; flagged for human review.');
  }
  if (ev.effectiveStatus === 'superseded') {
    uncertaintyNotices.push(`Replaced by newer notice ${record.supersededById || ''}.`);
  }
  if (matchResult?.uncertain) {
    uncertaintyNotices.push(matchResult.summary);
  }

  return {
    headline: plainLanguage
      ? normalized.plainTitle || normalized.title
      : normalized.title,
    hazardText: plainLanguage
      ? normalized.plainHazardSummary || normalized.hazardSummary
      : normalized.hazardSummary,
    remedyText: normalized.remedySummary || 'Remedy instructions are not specified in this notice.',
    steps: Array.isArray(normalized.actionSteps) ? normalized.actionSteps : [],
    journeySteps: USER_JOURNEY_STEPS,
    missingDisclosures,
    uncertaintyNotices,
    legalDisclaimer:
      'Informational summary only. Civic Help Setu does not issue legal conclusions, compensation awards, or safety clearances.',
  };
}

/**
 * Jurisdiction-aware filtering of official recall records.
 * Unknown jurisdiction records appear only when state === 'All' (never assumed national).
 */
export function filterRecallRecords(records = PRODUCT_RECALL_RECORDS, filters = {}, nowMs = Date.now()) {
  const {
    state = 'All',
    district = 'All',
    brand = 'All',
    category = 'All',
    authorityId = 'All',
    status = 'All',
    query = '',
    groupDuplicates = false,
  } = filters;

  const { recordGroupMeta } = detectDuplicateRecallRecords(records);
  const qNorm = normalizeText(query);

  const filtered = records
    .map((rec) => {
      const normalized = normalizeRecallRecord(rec, nowMs);
      const dupMeta = recordGroupMeta[rec.id] || {
        isDuplicateCopy: false,
        siblingCount: 1,
        primaryRecordId: rec.id,
        siblingIds: [rec.id],
      };
      return {
        ...normalized,
        duplicateMeta: dupMeta,
      };
    })
    .filter((rec) => {
      if (groupDuplicates && rec.duplicateMeta.isDuplicateCopy) {
        return false;
      }

      if (state !== 'All') {
        const place = district !== 'All' ? { state, district } : { state };
        if (!matchesJurisdiction(rec, place)) {
          return false;
        }
      }

      if (brand !== 'All' && normalizeText(rec.brand || '') !== normalizeText(brand)) return false;

      if (category !== 'All' && rec.category !== category) {
        return false;
      }

      if (authorityId !== 'All' && rec.authorityId !== authorityId) {
        return false;
      }

      if (status !== 'All' && rec.evaluation.effectiveStatus !== status) {
        return false;
      }

      if (qNorm) {
        const haystack = normalizeText(
          [
            rec.title,
            rec.plainTitle,
            rec.brand,
            rec.productName,
            rec.manufacturerName,
            rec.noticeReference,
            rec.authorityName,
            ...(rec.modelNumbers || []),
            ...(rec.batchNumbers || []),
          ].join(' ')
        );
        if (!haystack.includes(qNorm)) {
          return false;
        }
      }

      return true;
    });

  return filtered;
}

/**
 * Extracts available State/UT and District options from recall fixtures + standard jurisdiction list.
 */
export function getRecallJurisdictionOptions(records = PRODUCT_RECALL_RECORDS) {
  const districtsByState = {};
  for (const state of INDIAN_STATES_AND_UTS) {
    districtsByState[state] = new Set();
  }
  for (const rec of records) {
    const j = normalizeJurisdiction(rec?.jurisdiction);
    if (!j || j.level === 'national') continue;
    for (const st of j.states) {
      if (!districtsByState[st]) districtsByState[st] = new Set();
      for (const dist of j.districts) {
        districtsByState[st].add(dist);
      }
    }
  }
  return {
    states: INDIAN_STATES_AND_UTS,
    districtsByState: Object.fromEntries(
      Object.entries(districtsByState).map(([k, set]) => [k, [...set].sort()])
    ),
  };
}

/**
 * Executes an async recall lookup with structured error handling for failed/timed-out lookups.
 */
export async function executeRecallLookup(fetcher, filters = {}, nowMs = Date.now()) {
  if (typeof fetcher !== 'function') {
    const records = filterRecallRecords(PRODUCT_RECALL_RECORDS, filters, nowMs);
    return {
      ok: true,
      records,
      totalRecords: PRODUCT_RECALL_RECORDS.length,
      errorCode: null,
      userMessage: '',
    };
  }

  try {
    const raw = await fetcher(filters);
    if (!Array.isArray(raw)) {
      return {
        ok: false,
        records: [],
        totalRecords: 0,
        errorCode: 'INVALID_LOOKUP_PAYLOAD',
        userMessage: 'Recall lookup returned an unexpected format. No unverified records were inferred.',
      };
    }
    const reviewed = reviewedNotices(raw);
    const records = filterRecallRecords(reviewed, filters, nowMs);
    return {
      ok: true,
      records,
      totalRecords: reviewed.length,
      errorCode: null,
      userMessage: '',
    };
  } catch (err) {
    return {
      ok: false,
      records: [],
      totalRecords: 0,
      errorCode: 'LOOKUP_FAILED',
      userMessage:
        err?.message && !checkRecallPrivacyBoundary(err.message).blocked
          ? `Recall lookup failed (${sanitizePlainText(err.message, { max: 140, multiline: false })}). Retry or verify directly on official portals.`
          : 'Recall lookup failed. Retry or verify directly on official regulator portals.',
    };
  }
}

/**
 * Creates a strictly separated, unverified user observation draft.
 * Blocks credentials and personal data.
 */
export function createUserObservation(input = {}, nowIso = new Date().toISOString()) {
  const productHint = sanitizePlainText(input.productHint || '', { max: 120, multiline: false });
  const observedLocation = sanitizePlainText(input.observedLocation || '', { max: 100, multiline: false });
  const note = sanitizePlainText(input.note || '', { max: MAX_OBSERVATION_LENGTH, multiline: true });
  const relatedRecordId = sanitizePlainText(input.relatedRecordId || '', { max: 100, multiline: false });

  if (!productHint) {
    throw new Error('Describe the product name or batch you observed.');
  }
  if (!note || note.length < 10) {
    throw new Error('Provide a brief factual observation (at least 10 characters).');
  }

  const combined = `${productHint}\n${observedLocation}\n${note}`;
  const privacy = checkRecallPrivacyBoundary(combined);
  if (privacy.blocked) {
    throw new Error(
      `Submission blocked: contains ${privacy.reasons.join(', ')}. Never submit credentials or personal identifiers.`
    );
  }

  return {
    observationId: `obs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    recordOrigin: RECALL_RECORD_ORIGINS.USER_OBSERVATION,
    verificationState: 'unverified_pending_human_review',
    isOfficialRecord: false,
    relatedRecordId: relatedRecordId || null,
    productHint,
    observedLocation: observedLocation || 'Location not specified',
    note,
    createdAt: nowIso,
    uncertaintyLabel:
      'Unverified user observation — not an official regulator finding and never merged into official recall status without human verification.',
  };
}

/**
 * Creates a human-review queue item for corrections, conflicts, extracted clauses, or sensitive submissions.
 */
export function createHumanReviewSubmission(input = {}, nowIso = new Date().toISOString()) {
  const category = HUMAN_REVIEW_CATEGORIES.includes(input.category) ? input.category : null;
  if (!category) {
    throw new Error('Select a valid review category (correction, conflict_resolution, extracted_clause, or sensitive_submission).');
  }

  const relatedRecordId = sanitizePlainText(input.relatedRecordId || '', { max: 100, multiline: false });
  const summary = sanitizePlainText(input.summary || '', { max: 240, multiline: false });
  const proposedUpdate = sanitizePlainText(input.proposedUpdate || '', { max: 400, multiline: true });

  if (!relatedRecordId || !summary) {
    throw new Error('Select a related recall notice and enter a clear review summary.');
  }

  const privacy = checkRecallPrivacyBoundary(`${summary}\n${proposedUpdate}`);
  if (privacy.blocked) {
    throw new Error(
      `Review submission blocked: contains ${privacy.reasons.join(', ')}. Remove personal identifiers and credentials.`
    );
  }

  return {
    reviewId: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    relatedRecordId,
    summary,
    proposedUpdate: proposedUpdate || 'Flagged for manual verification against official dated notice.',
    submittedByRole: sanitizePlainText(input.submittedByRole || 'civic_reviewer', { max: 40, multiline: false }),
    status: 'pending_review',
    createdAt: nowIso,
    auditHistory: [
      {
        at: nowIso,
        action: 'created',
        actorRole: sanitizePlainText(input.submittedByRole || 'civic_reviewer', { max: 40, multiline: false }),
        note: summary,
      },
    ],
  };
}

/**
 * Applies a human reviewer decision and appends an immutable audit history entry.
 */
export function transitionHumanReviewDecision(reviewItem, decisionInput = {}, nowIso = new Date().toISOString()) {
  if (!reviewItem || typeof reviewItem !== 'object') {
    throw new Error('Review item is required.');
  }
  const nextStatus = HUMAN_REVIEW_DECISIONS.includes(decisionInput.status) ? decisionInput.status : null;
  if (!nextStatus || nextStatus === 'pending_review') {
    throw new Error('Choose a review decision: approved, needs_clarification, or rejected.');
  }

  const rationale = sanitizePlainText(decisionInput.rationale || '', {
    max: MAX_REVIEW_RATIONALE_LENGTH,
    multiline: true,
  });
  if (!rationale) {
    throw new Error('Provide a brief human-review rationale for the audit log.');
  }

  const privacy = checkRecallPrivacyBoundary(rationale);
  if (privacy.blocked) {
    throw new Error(
      `Audit note blocked: contains ${privacy.reasons.join(', ')}. Keep personal identifiers and credentials out of audit logs.`
    );
  }

  const actorRole = sanitizePlainText(decisionInput.actorRole || 'human_verifier', { max: 40, multiline: false });
  const priorHistory = Array.isArray(reviewItem.auditHistory) ? reviewItem.auditHistory : [];

  return {
    ...reviewItem,
    status: nextStatus,
    lastReviewedAt: nowIso,
    auditHistory: [
      ...priorHistory,
      {
        at: nowIso,
        action: `decision:${nextStatus}`,
        actorRole,
        note: rationale,
      },
    ],
  };
}

/**
 * Builds a plain-text printable case summary separating Official Record,
 * Batch Match Uncertainty, Local Checklist/Evidence Notes, and User Observations.
 */
export function buildPrintableCaseSummary({
  record,
  matchResult = null,
  checklist = {},
  checklistItems = [],
  privateNote = '',
  observations = [],
  generatedAt = new Date().toISOString(),
  nowMs = Date.now(),
} = {}) {
  const normalized = normalizeRecallRecord(record, nowMs);
  const ev = normalized.evaluation;
  const safeNote = sanitizePlainText(privateNote || '', { max: MAX_EVIDENCE_NOTE_LENGTH, multiline: true });

  const lines = [
    'CIVIC HELP SETU — CONSUMER PRODUCT RECALL CASE SUMMARY',
    `Generated: ${generatedAt}`,
    'Boundary: Informational summary only. Not legal advice, fee calculation, or safety clearance.',
    '',
    '--- SECTION 1: OFFICIAL / DATED PUBLIC RECORD ---',
    `Notice Reference: ${normalized.noticeReference || normalized.id || 'Not specified'}`,
    `Product: ${normalized.productName || 'Not specified'}`,
    `Manufacturer: ${normalized.manufacturerName || 'Not specified'}`,
    `Authority: ${normalized.authority.authorityName}`,
    `Record Origin: ${normalized.recordOrigin}`,
    `Geography Scope: ${normalized.geography.label}`,
    `Status: ${ev.effectiveStatus} (${ev.statusMessage})`,
    ...(normalized.datedBulletin ? [`Dated bulletin: ${normalized.datedBulletin}`] : []),
    `${normalized.dateLabel || 'Publication Date'}: ${normalized.dates.publicationDate || 'Not specified'}`,
    `Verification Date: ${normalized.dates.verificationDate || 'Not specified'}`,
    `Effective Window: ${normalized.dates.effectiveFrom || 'Not specified'} to ${normalized.dates.effectiveTo || 'Not specified in notice'}`,
    `Official Source URL: ${normalized.officialSourceUrl || 'Unavailable / awaiting verification'}`,
    `Listed Models: ${(normalized.modelNumbers || []).join(', ') || 'Not specified'}`,
    `Listed Batches: ${(normalized.batchNumbers || []).join(', ') || 'None explicitly enumerated'}${(normalized.batchRanges || []).length ? ` (+ ranges: ${normalized.batchRanges.map((r) => `${r.prefix}${r.start}..${r.end}`).join(', ')})` : ''}`,
    `Hazard Summary: ${normalized.hazardSummary || 'Not specified'}`,
    `Remedy Summary: ${normalized.remedySummary || 'Not specified'}`,
    `Missing / Incomplete Fields: ${ev.missingFields.length ? ev.missingFields.join(', ') : 'None detected'}`,
    '',
    '--- SECTION 2: BATCH / MODEL MATCH RESULT ---',
    matchResult
      ? `Outcome: ${matchResult.matchOutcome} | ${matchResult.summary}`
      : 'No batch or model check recorded in this session.',
    '',
    '--- SECTION 3: DEVICE-LOCAL CHECKLIST & PRIVATE EVIDENCE NOTES ---',
  ];

  for (const item of checklistItems) {
    lines.push(`[${checklist[item.id] ? 'x' : ' '}] ${item.label}`);
  }
  lines.push(`Private Note: ${safeNote || '(No local evidence note saved)'}`);

  lines.push('', '--- SECTION 4: UNVERIFIED USER OBSERVATIONS (SEPARATE FROM OFFICIAL DATA) ---');
  if (!observations || observations.length === 0) {
    lines.push('None recorded for this notice.');
  } else {
    for (const obs of observations) {
      lines.push(
        `- [${obs.verificationState}] (${obs.createdAt}) ${obs.observedLocation}: ${obs.note}`
      );
    }
  }

  return lines.join('\n');
}

/**
 * Builds a clean shareable URL containing only safe public filter parameters.
 * Excludes batch serials, private notes, and any sensitive text.
 */
export function buildSafeRecallShareUrl(filters = {}, origin = 'https://civic-help-setu.local') {
  const params = new URLSearchParams();
  if (filters.state && filters.state !== 'All') params.set('state', filters.state);
  if (filters.district && filters.district !== 'All') params.set('district', filters.district);
  if (filters.brand && filters.brand !== 'All') params.set('brand', filters.brand);
  if (filters.category && filters.category !== 'All') params.set('cat', filters.category);
  if (filters.authorityId && filters.authorityId !== 'All') params.set('auth', filters.authorityId);
  if (filters.status && filters.status !== 'All') params.set('status', filters.status);

  const safeQuery = sanitizePlainText(filters.query || '', { max: 80, multiline: false });
  if (safeQuery && !checkRecallPrivacyBoundary(safeQuery).blocked) {
    params.set('q', safeQuery);
  }

  const qs = params.toString();
  return `${origin}/product-recalls${qs ? `?${qs}` : ''}`;
}

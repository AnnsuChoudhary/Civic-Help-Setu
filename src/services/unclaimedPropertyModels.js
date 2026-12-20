/**
 * Reusable Domain Models for Jurisdiction-Aware Civic Verification (#3822)
 *
 * Models:
 * - Authority (`createAuthorityModel`)
 * - Geography (`createGeographyScope`)
 * - Category (`createPropertyCategory`)
 * - Status & Certainty (`NOTICE_LIFECYCLE_STATUS`, `DATA_CERTAINTY_LEVELS`, `createNoticeStatus`)
 * - Effective Dates & Source Provenance (`createEffectiveDateWindow`, `createSourceProvenance`)
 * - Public Notice / Official Rule Record (`createPublicNoticeRecord`)
 *
 * Pure Evaluators:
 * - `evaluateEffectiveStatus`
 * - `evaluateSourceFreshness`
 * - `resolveSupersessionChain`
 * - `detectDuplicateRecords`
 * - `detectNoticeConflicts`
 * - `assessRecordCompleteness`
 *
 * Guardrails:
 * - Every relative import uses `.js` for plain Node ESM compatibility.
 * - Never invents or infers missing fees, deadlines, legal conclusions, or statuses.
 * - Distinguishes official source records from user-submitted observations.
 */

import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const DEFAULT_STALE_DAYS = 180;

export const GEOGRAPHY_LEVELS = Object.freeze({
  NATIONAL: 'national',
  STATE: 'state',
  DISTRICT: 'district',
  LOCAL: 'local',
  UNKNOWN: 'unknown',
});

export const PROPERTY_CATEGORIES = Object.freeze({
  UNCLAIMED_DEPOSITS: 'unclaimed_deposits',
  FINANCIAL_ASSETS: 'financial_assets',
  IMMOVABLE_PROPERTY: 'immovable_property',
});

export const AUTHORITY_TYPES = Object.freeze({
  CENTRAL_BANKING_REGULATOR: 'central_banking_regulator',
  SECURITIES_INVESTOR_AUTHORITY: 'securities_investor_authority',
  INSURANCE_REGULATOR: 'insurance_regulator',
  PROVIDENT_FUND_AUTHORITY: 'provident_fund_authority',
  POSTAL_SAVINGS_AUTHORITY: 'postal_savings_authority',
  STATE_REVENUE_AUTHORITY: 'state_revenue_authority',
  MUNICIPAL_AUTHORITY: 'municipal_authority',
  CYBER_FRAUD_HELPLINE: 'cyber_fraud_helpline',
  UNKNOWN: 'unknown',
});

export const NOTICE_LIFECYCLE_STATUS = Object.freeze({
  CURRENT: 'current',
  AMENDED_ACTIVE: 'amended_active',
  SUPERSEDED: 'superseded',
  EXPIRED: 'expired',
  FUTURE_EFFECTIVE: 'future_effective',
  INCOMPLETE_RECORD: 'incomplete_record',
});

export const DATA_CERTAINTY_LEVELS = Object.freeze({
  OFFICIAL_VERIFIED: 'official_verified',
  STALE_NEEDS_RECHECK: 'stale_needs_recheck',
  INCOMPLETE_UNVERIFIED: 'incomplete_unverified',
  CONFLICTING_SOURCES: 'conflicting_sources',
  DUPLICATE_RECORD: 'duplicate_record',
  USER_OBSERVATION_UNVERIFIED: 'user_observation_unverified',
  COVERAGE_GAP: 'coverage_gap',
});

export const RECORD_ORIGIN = Object.freeze({
  OFFICIAL_SOURCE: 'official_source',
  USER_OBSERVATION: 'user_observation',
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDateTimestamp(input) {
  if (!input) return NaN;
  const raw = String(input).trim();
  if (ISO_DATE_RE.test(raw)) {
    return Date.parse(`${raw}T12:00:00+05:30`);
  }
  const ts = Date.parse(raw);
  return Number.isFinite(ts) ? ts : NaN;
}

export function isValidDateValue(input) {
  return Number.isFinite(parseDateTimestamp(input));
}

export function createAuthorityModel(input = {}) {
  const officialPortalUrl = safeHttpUrl(input.officialPortalUrl || '');
  const grievancePortalUrl = safeHttpUrl(input.grievancePortalUrl || '');
  const allowedDomains = Array.isArray(input.allowedDomains)
    ? input.allowedDomains
        .map((d) => sanitizePlainText(String(d || '').toLowerCase(), { max: 120, multiline: false }))
        .filter(Boolean)
    : [];

  return Object.freeze({
    id: sanitizePlainText(input.id || 'unknown-authority', { max: 80, multiline: false }),
    name: sanitizePlainText(input.name || 'Authority not specified in record', { max: 200, multiline: false }),
    shortName: sanitizePlainText(input.shortName || input.name || 'Unverified', { max: 60, multiline: false }),
    authorityType: Object.values(AUTHORITY_TYPES).includes(input.authorityType)
      ? input.authorityType
      : AUTHORITY_TYPES.UNKNOWN,
    jurisdictionLevel: Object.values(GEOGRAPHY_LEVELS).includes(input.jurisdictionLevel)
      ? input.jurisdictionLevel
      : GEOGRAPHY_LEVELS.UNKNOWN,
    officialPortalUrl: officialPortalUrl || null,
    grievancePortalUrl: grievancePortalUrl || null,
    helpline: sanitizePlainText(input.helpline || '', { max: 80, multiline: false }) || null,
    allowedDomains: Object.freeze(allowedDomains),
  });
}

export function createGeographyScope(input = {}) {
  const level = Object.values(GEOGRAPHY_LEVELS).includes(input.level)
    ? input.level
    : GEOGRAPHY_LEVELS.UNKNOWN;

  const state = sanitizePlainText(input.state || '', { max: 80, multiline: false }) || null;
  const district = sanitizePlainText(input.district || '', { max: 80, multiline: false }) || null;
  const jurisdictionCode =
    sanitizePlainText(input.jurisdictionCode || '', { max: 32, multiline: false }) ||
    (level === GEOGRAPHY_LEVELS.NATIONAL ? 'IN' : 'IN-UNKNOWN');

  const coverageStatus = ['verified', 'partial', 'coverage_gap'].includes(input.coverageStatus)
    ? input.coverageStatus
    : state || level === GEOGRAPHY_LEVELS.NATIONAL
      ? 'verified'
      : 'coverage_gap';

  return Object.freeze({
    level,
    jurisdictionCode,
    state,
    district,
    localBody: sanitizePlainText(input.localBody || '', { max: 120, multiline: false }) || null,
    coverageStatus,
    coverageNote: sanitizePlainText(input.coverageNote || '', { max: 320, multiline: true }) || null,
  });
}

export function createPropertyCategory(input = {}) {
  return Object.freeze({
    id: Object.values(PROPERTY_CATEGORIES).includes(input.id)
      ? input.id
      : PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
    label: sanitizePlainText(input.label || 'Unknown Asset Category', { max: 120, multiline: false }),
    plainLabel: sanitizePlainText(input.plainLabel || input.label || '', { max: 140, multiline: false }),
    statutoryBasis: sanitizePlainText(input.statutoryBasis || 'Not stated in verified record', {
      max: 240,
      multiline: true,
    }),
    generalThresholdNote: sanitizePlainText(
      input.generalThresholdNote || 'Check official regulator circular; threshold is not inferred.',
      { max: 320, multiline: true }
    ),
    claimRuleSummary: sanitizePlainText(input.claimRuleSummary || '', { max: 400, multiline: true }),
    distinguishingMarkers: Object.freeze(
      Array.isArray(input.distinguishingMarkers)
        ? input.distinguishingMarkers.map((m) => sanitizePlainText(m, { max: 200, multiline: false }))
        : []
    ),
  });
}

export function createEffectiveDateWindow(input = {}) {
  const effectiveFrom = isValidDateValue(input.effectiveFrom) ? String(input.effectiveFrom).trim() : null;
  const effectiveTo = isValidDateValue(input.effectiveTo) ? String(input.effectiveTo).trim() : null;
  const fromTs = parseDateTimestamp(effectiveFrom);
  const toTs = parseDateTimestamp(effectiveTo);
  const isRangeValid =
    Boolean(effectiveFrom) &&
    Number.isFinite(fromTs) &&
    (!effectiveTo || (Number.isFinite(toTs) && toTs >= fromTs));

  return Object.freeze({
    effectiveFrom,
    effectiveTo,
    isRangeValid,
    rangeNote: !effectiveFrom
      ? 'Effective start date missing in source record — do not assume when this rule took effect.'
      : !isRangeValid
        ? 'Effective date range is inconsistent (effectiveTo precedes effectiveFrom) — human review required.'
        : null,
  });
}

export function createSourceProvenance(input = {}) {
  const sourceUrl = safeHttpUrl(input.sourceUrl || '');
  const publicationDate = isValidDateValue(input.publicationDate)
    ? String(input.publicationDate).trim()
    : null;
  const verificationDate = isValidDateValue(input.verificationDate)
    ? String(input.verificationDate).trim()
    : null;

  const supersessionHistory = Array.isArray(input.supersessionHistory)
    ? input.supersessionHistory.map((entry) =>
        Object.freeze({
          noticeId: sanitizePlainText(entry.noticeId || '', { max: 80, multiline: false }),
          version: Number.isFinite(Number(entry.version)) ? Number(entry.version) : null,
          title: sanitizePlainText(entry.title || '', { max: 220, multiline: false }),
          publicationDate: isValidDateValue(entry.publicationDate)
            ? String(entry.publicationDate).trim()
            : null,
          effectiveFrom: isValidDateValue(entry.effectiveFrom) ? String(entry.effectiveFrom).trim() : null,
          effectiveTo: isValidDateValue(entry.effectiveTo) ? String(entry.effectiveTo).trim() : null,
          changeSummary: sanitizePlainText(entry.changeSummary || '', { max: 320, multiline: true }),
          sourceUrl: safeHttpUrl(entry.sourceUrl || '') || null,
        })
      )
    : [];

  return Object.freeze({
    sourceUrl: sourceUrl || null,
    sourceTitle: sanitizePlainText(input.sourceTitle || '', { max: 200, multiline: false }) || null,
    publicationDate,
    verificationDate,
    verifiedBy: sanitizePlainText(input.verifiedBy || 'Unverified', { max: 120, multiline: false }),
    supersedesId: sanitizePlainText(input.supersedesId || '', { max: 80, multiline: false }) || null,
    supersededById: sanitizePlainText(input.supersededById || '', { max: 80, multiline: false }) || null,
    amendmentNote: sanitizePlainText(input.amendmentNote || '', { max: 320, multiline: true }) || null,
    supersessionHistory: Object.freeze(supersessionHistory),
  });
}

export function createNoticeStatus(input = {}) {
  const lifecycle = Object.values(NOTICE_LIFECYCLE_STATUS).includes(input.lifecycle)
    ? input.lifecycle
    : NOTICE_LIFECYCLE_STATUS.INCOMPLETE_RECORD;

  const certainty = Object.values(DATA_CERTAINTY_LEVELS).includes(input.certainty)
    ? input.certainty
    : DATA_CERTAINTY_LEVELS.INCOMPLETE_UNVERIFIED;

  return Object.freeze({
    lifecycle,
    certainty,
    origin: input.origin === RECORD_ORIGIN.USER_OBSERVATION
      ? RECORD_ORIGIN.USER_OBSERVATION
      : RECORD_ORIGIN.OFFICIAL_SOURCE,
    uncertaintyNote: sanitizePlainText(input.uncertaintyNote || '', { max: 360, multiline: true }) || null,
  });
}

export function createPublicNoticeRecord(input = {}) {
  const authority = createAuthorityModel(input.authority || {});
  const geography = createGeographyScope(input.geography || {});
  const effectiveWindow = createEffectiveDateWindow(input.effectiveWindow || input);
  const provenance = createSourceProvenance(input.provenance || input);

  return Object.freeze({
    id: sanitizePlainText(input.id || '', { max: 80, multiline: false }),
    topicKey: sanitizePlainText(input.topicKey || '', { max: 80, multiline: false }),
    noticeNumber: sanitizePlainText(input.noticeNumber || '', { max: 80, multiline: false }) || null,
    version: Number.isFinite(Number(input.version)) ? Number(input.version) : 1,
    categoryId: Object.values(PROPERTY_CATEGORIES).includes(input.categoryId)
      ? input.categoryId
      : PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
    title: sanitizePlainText(input.title || 'Untitled Notice Record', { max: 240, multiline: false }),
    plainSummary: sanitizePlainText(input.plainSummary || '', { max: 600, multiline: true }),
    authority,
    geography,
    effectiveWindow,
    provenance,
    claimChannel: sanitizePlainText(input.claimChannel || '', { max: 240, multiline: true }) || null,
    officialFeeStatement:
      sanitizePlainText(input.officialFeeStatement || '', { max: 240, multiline: true }) || null,
    officialDeadlineStatement:
      sanitizePlainText(input.officialDeadlineStatement || '', { max: 240, multiline: true }) || null,
    declaredStatusLabel:
      sanitizePlainText(input.declaredStatusLabel || '', { max: 120, multiline: false }) || null,
    conflictGroupId: sanitizePlainText(input.conflictGroupId || '', { max: 80, multiline: false }) || null,
    conflictNote: sanitizePlainText(input.conflictNote || '', { max: 320, multiline: true }) || null,
    origin: RECORD_ORIGIN.OFFICIAL_SOURCE,
  });
}

/**
 * Evaluates lifecycle status of a public notice as of a given reference date.
 * Never infers an active status if effectiveFrom or effectiveWindow is invalid/missing.
 */
export function evaluateEffectiveStatus(record, asOfDate = new Date()) {
  if (!record || !record.effectiveWindow) {
    return {
      lifecycle: NOTICE_LIFECYCLE_STATUS.INCOMPLETE_RECORD,
      reason: 'Missing effective date window.',
    };
  }
  if (record.provenance?.supersededById) {
    return {
      lifecycle: NOTICE_LIFECYCLE_STATUS.SUPERSEDED,
      reason: `Superseded by ${record.provenance.supersededById}.`,
    };
  }
  if (!record.effectiveWindow.effectiveFrom || !record.effectiveWindow.isRangeValid) {
    return {
      lifecycle: NOTICE_LIFECYCLE_STATUS.INCOMPLETE_RECORD,
      reason:
        record.effectiveWindow.rangeNote ||
        'Effective date is missing or invalid; status cannot be inferred.',
    };
  }

  const refTs =
    asOfDate instanceof Date
      ? asOfDate.getTime()
      : parseDateTimestamp(asOfDate) || Date.now();
  const fromTs = parseDateTimestamp(record.effectiveWindow.effectiveFrom);
  const toTs = record.effectiveWindow.effectiveTo
    ? parseDateTimestamp(record.effectiveWindow.effectiveTo)
    : Infinity;

  if (refTs < fromTs) {
    return {
      lifecycle: NOTICE_LIFECYCLE_STATUS.FUTURE_EFFECTIVE,
      reason: `Takes effect on ${record.effectiveWindow.effectiveFrom}.`,
    };
  }
  if (refTs > toTs) {
    return {
      lifecycle: NOTICE_LIFECYCLE_STATUS.EXPIRED,
      reason: `Effective window ended on ${record.effectiveWindow.effectiveTo}.`,
    };
  }
  if (record.provenance?.supersedesId) {
    return {
      lifecycle: NOTICE_LIFECYCLE_STATUS.AMENDED_ACTIVE,
      reason: `Active amended notice (supersedes ${record.provenance.supersedesId}).`,
    };
  }
  return {
    lifecycle: NOTICE_LIFECYCLE_STATUS.CURRENT,
    reason: `Active within effective window from ${record.effectiveWindow.effectiveFrom}.`,
  };
}

/**
 * Evaluates source freshness against referenceDate.
 */
export function evaluateSourceFreshness(
  provenance,
  referenceDate = new Date(),
  staleAfterDays = DEFAULT_STALE_DAYS
) {
  if (!provenance?.verificationDate) {
    return {
      status: 'missing_verification_date',
      isStale: true,
      ageDays: null,
      label: 'Verification Date Missing',
      warning: 'No verification date recorded; confirm directly on the official authority portal.',
    };
  }
  const refTs =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : parseDateTimestamp(referenceDate);
  const verTs = parseDateTimestamp(provenance.verificationDate);
  if (!Number.isFinite(refTs) || !Number.isFinite(verTs)) {
    return {
      status: 'missing_verification_date',
      isStale: true,
      ageDays: null,
      label: 'Invalid Verification Date',
      warning: 'Verification date could not be parsed; re-verify before relying on this record.',
    };
  }

  const ageDays = Math.max(0, Math.floor((refTs - verTs) / (1000 * 60 * 60 * 24)));
  if (ageDays > staleAfterDays) {
    return {
      status: 'stale',
      isStale: true,
      ageDays,
      label: `Stale (${ageDays}d old — Re-verify)`,
      warning: `Last verified ${ageDays} days ago (exceeds ${staleAfterDays}-day freshness window). Check official portal for amendments.`,
    };
  }
  return {
    status: 'fresh',
    isStale: false,
    ageDays,
    label: `Verified (${ageDays}d ago)`,
    warning: null,
  };
}

/**
 * Resolves full supersession history chain for a notice safely (cycle-guarded).
 */
export function resolveSupersessionChain(noticeId, records = []) {
  const byId = new Map(records.map((r) => [r.id, r]));
  const start = byId.get(noticeId);
  if (!start) {
    return { found: false, chain: [], activeSuccessor: null, isSuperseded: false, amendmentCount: 0 };
  }

  // Walk backwards to oldest predecessor
  const visitedBack = new Set([start.id]);
  let root = start;
  while (root.provenance?.supersedesId && byId.has(root.provenance.supersedesId)) {
    const prevId = root.provenance.supersedesId;
    if (visitedBack.has(prevId)) break;
    visitedBack.add(prevId);
    root = byId.get(prevId);
  }

  // Walk forward from root to build chronological chain
  const visitedFwd = new Set();
  const chain = [];
  let cursor = root;
  while (cursor && !visitedFwd.has(cursor.id)) {
    visitedFwd.add(cursor.id);
    chain.push({
      id: cursor.id,
      version: cursor.version,
      noticeNumber: cursor.noticeNumber,
      title: cursor.title,
      publicationDate: cursor.provenance?.publicationDate || null,
      effectiveFrom: cursor.effectiveWindow?.effectiveFrom || null,
      effectiveTo: cursor.effectiveWindow?.effectiveTo || null,
      amendmentNote: cursor.provenance?.amendmentNote || null,
      sourceUrl: cursor.provenance?.sourceUrl || null,
    });
    const nextId = cursor.provenance?.supersededById;
    cursor = nextId && byId.has(nextId) ? byId.get(nextId) : null;
  }

  const latest = chain[chain.length - 1] || null;
  return {
    found: true,
    chain,
    activeSuccessor: latest && latest.id !== start.id ? byId.get(latest.id) : null,
    isSuperseded: Boolean(start.provenance?.supersededById),
    amendmentCount: Math.max(0, chain.length - 1),
  };
}

/**
 * Detects duplicate notices without silently deleting them.
 * Two notices are flagged as duplicate candidates if they share:
 * - same non-empty normalized (authorityId + noticeNumber + jurisdictionCode), OR
 * - same normalized (title + publicationDate + categoryId + jurisdictionCode)
 */
export function detectDuplicateRecords(records = []) {
  const byNoticeNumber = new Map();
  const byTitleAndDate = new Map();
  const duplicateMap = new Map();

  for (const rec of records) {
    const authId = String(rec.authority?.id || '').toLowerCase();
    const jCode = String(rec.geography?.jurisdictionCode || '').toLowerCase();
    if (rec.noticeNumber) {
      const key = `num::${authId}::${jCode}::${rec.noticeNumber.trim().toLowerCase()}`;
      if (!byNoticeNumber.has(key)) byNoticeNumber.set(key, []);
      byNoticeNumber.get(key).push(rec.id);
    }
    const pubDate = rec.provenance?.publicationDate || '';
    const normTitle = String(rec.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (normTitle && pubDate) {
      const key = `title::${rec.categoryId}::${jCode}::${pubDate}::${normTitle}`;
      if (!byTitleAndDate.has(key)) byTitleAndDate.set(key, []);
      byTitleAndDate.get(key).push(rec.id);
    }
  }

  for (const [groupKey, ids] of [...byNoticeNumber.entries(), ...byTitleAndDate.entries()]) {
    if (ids.length > 1) {
      for (const id of ids) {
        const existing = duplicateMap.get(id) || { isDuplicate: true, peerIds: new Set(), groupKeys: [] };
        ids.filter((other) => other !== id).forEach((other) => existing.peerIds.add(other));
        existing.groupKeys.push(groupKey);
        duplicateMap.set(id, existing);
      }
    }
  }

  return Object.fromEntries(
    [...duplicateMap.entries()].map(([id, info]) => [
      id,
      {
        isDuplicate: true,
        peerIds: [...info.peerIds],
        groupKeys: info.groupKeys,
        warning: `Duplicate notice record detected (${[...info.peerIds].join(', ')}). Preserved visibly for human reconciliation; verify which copy is authoritative.`,
      },
    ])
  );
}

/**
 * Detects conflicting active notices or explicit conflict groups without auto-adjudicating.
 */
export function detectNoticeConflicts(records = [], asOfDate = new Date()) {
  const conflictMap = new Map();
  const activeRecords = records.filter((rec) => {
    const { lifecycle } = evaluateEffectiveStatus(rec, asOfDate);
    return (
      lifecycle === NOTICE_LIFECYCLE_STATUS.CURRENT ||
      lifecycle === NOTICE_LIFECYCLE_STATUS.AMENDED_ACTIVE
    );
  });

  // Group by explicit conflictGroupId or overlapping (categoryId + jurisdictionCode + topicKey)
  const buckets = new Map();
  for (const rec of activeRecords) {
    const bucketKey = rec.conflictGroupId
      ? `group::${rec.conflictGroupId}`
      : rec.topicKey
        ? `topic::${rec.categoryId}::${rec.geography?.jurisdictionCode}::${rec.topicKey}`
        : null;
    if (!bucketKey) continue;
    if (!buckets.has(bucketKey)) buckets.set(bucketKey, []);
    buckets.get(bucketKey).push(rec);
  }

  for (const [bucketKey, items] of buckets.entries()) {
    if (items.length < 2) continue;
    // Exclude pairs already explained by direct supersession
    const hasUnlinkedDivergence = items.some((a, i) =>
      items.slice(i + 1).some((b) => {
        const linked =
          a.provenance?.supersededById === b.id ||
          b.provenance?.supersededById === a.id ||
          a.provenance?.supersedesId === b.id ||
          b.provenance?.supersedesId === a.id;
        if (linked) return false;
        return (
          a.officialDeadlineStatement !== b.officialDeadlineStatement ||
          a.officialFeeStatement !== b.officialFeeStatement ||
          a.claimChannel !== b.claimChannel ||
          a.declaredStatusLabel !== b.declaredStatusLabel ||
          Boolean(a.conflictGroupId && a.conflictGroupId === b.conflictGroupId)
        );
      })
    );
    if (!hasUnlinkedDivergence) continue;

    for (const rec of items) {
      const peerIds = items.filter((other) => other.id !== rec.id).map((other) => other.id);
      conflictMap.set(rec.id, {
        hasConflict: true,
        bucketKey,
        peerIds,
        reason:
          rec.conflictNote ||
          `Conflicting active notices or rules (${peerIds.join(', ')}). Human reviewer verification required before relying on deadlines, fees, or claim routes.`,
      });
    }
  }

  return Object.fromEntries(conflictMap.entries());
}

/**
 * Checks completeness of a notice/rule record and prevents inferring missing values.
 */
export function assessRecordCompleteness(record) {
  const missingFields = [];
  if (!record?.provenance?.sourceUrl) missingFields.push('sourceUrl');
  if (!record?.provenance?.publicationDate) missingFields.push('publicationDate');
  if (!record?.provenance?.verificationDate) missingFields.push('verificationDate');
  if (!record?.effectiveWindow?.effectiveFrom) missingFields.push('effectiveFrom');
  if (!record?.claimChannel) missingFields.push('claimChannel');
  if (!record?.officialFeeStatement) missingFields.push('officialFeeStatement');
  if (!record?.officialDeadlineStatement) missingFields.push('officialDeadlineStatement');
  if (!record?.declaredStatusLabel) missingFields.push('declaredStatusLabel');

  const isIncomplete = missingFields.length > 0;
  return {
    isIncomplete,
    missingFields,
    legalConclusionBlocked: true, // Always true: civic guide never issues a binding legal conclusion
    nonInferenceNotice: isIncomplete
      ? `Incomplete official record (missing: ${missingFields.join(', ')}). Missing fees, deadlines, statuses, or entitlements are NOT inferred.`
      : 'Dated official metadata present. Still does not constitute legal adjudication of an individual claim.',
  };
}

/**
 * Domain service for the Public Office Appointment Token and Counter Service
 * Disruption Monitor (#4353).
 *
 * Pure, deterministic helpers for:
 * - Extensible schema versioning, safe migration, and rollback
 * - Stable identifiers and duplicate ingestion / submission prevention
 * - Authority level validation across central, state, district, municipal, institutional
 * - Source freshness, conflict detection, missing fields, and certainty labeling
 * - Transparent multi-filter search, sorting, and match explanations
 * - Source-review moderation lifecycle (pending -> approved/correction_needed/rejected -> retired)
 * - Correction & appeal pathways with append-only PII-scrubbed audit log
 * - Safe private file validation and metadata stripping (.txt, .png, .jpg/.jpeg, .pdf)
 * - Cross-account private draft/evidence isolation and citation-preserving exports
 */

import { sanitizePlainText, safeHttpUrl } from '../../utils/safeContent.js';
import {
  AUTHORITY_LEVELS,
  COUNTER_STATUSES,
  DISRUPTION_CATEGORIES,
  MONITOR_SCHEMA_VERSION,
  OFFICIAL_RECORD_SEEDS,
  REVIEW_STATES,
} from './__fixtures__/officeTokenRecords.js';

export {
  AUTHORITY_LEVELS,
  COUNTER_STATUSES,
  DISRUPTION_CATEGORIES,
  MONITOR_SCHEMA_VERSION,
  REVIEW_STATES,
};

export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['0.9.0', '1.0.0']);
export const MAX_EVIDENCE_BYTES = 2 * 1024 * 1024; // 2 MB
export const PRIVATE_STORAGE_PREFIX = 'chs_office_token_monitor_private_v1';
export const DEFAULT_RETENTION_DAYS = 30;
export const ALLOWED_MODERATOR_ROLES = Object.freeze(['admin', 'reviewer']);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// Linear-time bounded PII patterns (never nested quantifiers)
const AADHAAR_RE = /\b[2-9][0-9]{3}(?:[ -]?[0-9]{4}){2}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?:\+91[- ]?)?[6-9][0-9]{9}\b/;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,128}\.[A-Za-z]{2,24}\b/;
const SENSITIVE_TERM_RE = /\b(?:otp|password|passcode|biometric\s+(?:data|template|scan|hash)|fingerprint\s+(?:data|template|image)|iris\s+(?:scan|template)|token\s*(?:#|no\.?|number)?\s*\d{3,})\b/i;

export const ALLOWED_REVIEW_TRANSITIONS = Object.freeze({
  pending: ['approved', 'correction_needed', 'rejected', 'retired'],
  approved: ['correction_needed', 'retired'],
  correction_needed: ['approved', 'rejected', 'retired'],
  rejected: ['pending', 'retired'],
  retired: ['pending'],
});

export class MonitorServiceError extends Error {
  constructor(code, message, details = []) {
    super(message);
    this.name = 'MonitorServiceError';
    this.code = code;
    this.details = details;
  }
}

function fail(code, message, details = []) {
  throw new MonitorServiceError(code, message, details);
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isValidTime24(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function slugPart(value, max = 48) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max);
}

export function buildStableMonitorId({ authorityLevel, jurisdiction, officeName, counterName }) {
  const parts = [
    slugPart(authorityLevel, 20),
    slugPart(jurisdiction, 28),
    slugPart(officeName, 44),
    slugPart(counterName, 44),
  ].filter(Boolean);
  return parts.join('--');
}

export function fnv1aHex(bytesOrString) {
  const bytes =
    typeof bytesOrString === 'string'
      ? new TextEncoder().encode(bytesOrString)
      : bytesOrString instanceof Uint8Array
        ? bytesOrString
        : new Uint8Array(bytesOrString || []);
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function computeSubmissionFingerprint(payload) {
  const canonical = JSON.stringify({
    recordId: String(payload?.recordId || '').trim().toLowerCase(),
    visitDate: String(payload?.visitDate || '').trim(),
    category: String(payload?.category || '').trim().toLowerCase(),
    summary: sanitizePlainText(payload?.summary || '', { max: 400, multiline: false }).toLowerCase(),
  });
  return `fp-${fnv1aHex(canonical)}`;
}

export function hasSensitiveMonitorPii(input) {
  const text = typeof input === 'string' ? input : JSON.stringify(input || {});
  const matches = [];
  if (AADHAAR_RE.test(text)) matches.push('Aadhaar-like 12-digit number');
  if (PAN_RE.test(text)) matches.push('PAN-like identifier');
  if (PHONE_RE.test(text)) matches.push('Phone number');
  if (EMAIL_RE.test(text)) matches.push('Email address');
  if (SENSITIVE_TERM_RE.test(text)) matches.push('OTP, password, biometric, or personal token number');
  return { hasSensitiveData: matches.length > 0, matches };
}

export function validateAuthorityMapping(authorityLevel, authority) {
  const errors = [];
  if (!authorityLevel || !Object.hasOwn(AUTHORITY_LEVELS, authorityLevel)) {
    errors.push(`authorityLevel must be one of: ${Object.keys(AUTHORITY_LEVELS).join(', ')}.`);
  }
  const cleanAuthority = sanitizePlainText(authority, { max: 140, multiline: false });
  if (!cleanAuthority || cleanAuthority.length < 3) {
    errors.push('Responsible authority name must be at least 3 characters.');
  }
  return { ok: errors.length === 0, errors, cleanAuthority };
}

export function validateMonitorRecordInput(input, referenceDate = '2026-12-23') {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Record payload must be an object.'], value: null };
  }

  const officeName = sanitizePlainText(input.officeName, { max: 120, multiline: false });
  const counterName = sanitizePlainText(input.counterName, { max: 120, multiline: false });
  const jurisdiction = sanitizePlainText(input.jurisdiction, { max: 80, multiline: false });
  const district = sanitizePlainText(input.district || '', { max: 80, multiline: false });
  const officeAddress = sanitizePlainText(input.officeAddress || '', { max: 200, multiline: false });

  if (!officeName) errors.push('Office name is required.');
  if (!counterName) errors.push('Counter name is required.');
  if (!jurisdiction) errors.push('Jurisdiction (state/UT or local body) is required.');

  const authCheck = validateAuthorityMapping(input.authorityLevel, input.authority);
  if (!authCheck.ok) errors.push(...authCheck.errors);

  const counterStatus = input.counterStatus || 'operational';
  if (!COUNTER_STATUSES.includes(counterStatus)) {
    errors.push(`counterStatus must be one of: ${COUNTER_STATUSES.join(', ')}.`);
  }

  const timings = input.timings || {};
  if (!isValidTime24(timings.openTime) || !isValidTime24(timings.closeTime)) {
    errors.push('timings.openTime and timings.closeTime must be valid 24-hour HH:MM strings.');
  } else if (toMinutes(timings.closeTime) <= toMinutes(timings.openTime)) {
    errors.push('timings.closeTime must be after timings.openTime.');
  }

  if (timings.effectiveFrom && !isValidIsoDate(timings.effectiveFrom)) {
    errors.push('timings.effectiveFrom must be a valid YYYY-MM-DD date.');
  }
  if (timings.effectiveTo && !isValidIsoDate(timings.effectiveTo)) {
    errors.push('timings.effectiveTo must be a valid YYYY-MM-DD date.');
  }
  if (
    isValidIsoDate(timings.effectiveFrom) &&
    isValidIsoDate(timings.effectiveTo) &&
    timings.effectiveTo < timings.effectiveFrom
  ) {
    errors.push('timings.effectiveTo cannot be earlier than timings.effectiveFrom.');
  }

  const source = input.source || {};
  const sourceName = sanitizePlainText(source.sourceName, { max: 160, multiline: false });
  const sourceUrl = safeHttpUrl(source.url);
  if (!sourceName) errors.push('source.sourceName is required.');
  if (!sourceUrl) errors.push('source.url must be a valid http:// or https:// URL.');
  if (!isValidIsoDate(source.issueDate)) {
    errors.push('source.issueDate must be a valid YYYY-MM-DD date.');
  } else if (isValidIsoDate(referenceDate) && source.issueDate > referenceDate) {
    errors.push('source.issueDate cannot be in the future.');
  }

  const interval = Number(
    source.reviewIntervalDays ?? AUTHORITY_LEVELS[input.authorityLevel]?.defaultReviewIntervalDays ?? 14
  );
  if (!Number.isInteger(interval) || interval < 1 || interval > 365) {
    errors.push('source.reviewIntervalDays must be an integer between 1 and 365.');
  }

  const lastCheckedAt = source.lastCheckedAt || `${referenceDate}T00:00:00.000Z`;
  if (Number.isNaN(Date.parse(lastCheckedAt))) {
    errors.push('source.lastCheckedAt must be a valid ISO timestamp.');
  }

  const pii = hasSensitiveMonitorPii({ officeName, counterName, counterNotice: input.counterNotice });
  if (pii.hasSensitiveData) {
    errors.push(`Public record fields must not contain sensitive personal identifiers (${pii.matches.join(', ')}).`);
  }

  if (errors.length > 0) {
    return { ok: false, errors, value: null };
  }

  const id =
    sanitizePlainText(input.id || '', { max: 140, multiline: false }) ||
    buildStableMonitorId({
      authorityLevel: input.authorityLevel,
      jurisdiction,
      officeName,
      counterName,
    });

  const normalized = {
    id,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    officeName,
    counterName,
    authorityLevel: input.authorityLevel,
    authority: authCheck.cleanAuthority,
    jurisdiction,
    district: district || jurisdiction,
    officeAddress: officeAddress || 'Not published in primary source',
    timings: {
      workingDays: sanitizePlainText(timings.workingDays || 'Monday to Friday', { max: 100, multiline: false }),
      openTime: timings.openTime,
      closeTime: timings.closeTime,
      lunchBreak: timings.lunchBreak ? sanitizePlainText(timings.lunchBreak, { max: 80, multiline: false }) : null,
      tokenIssueWindow: timings.tokenIssueWindow
        ? sanitizePlainText(timings.tokenIssueWindow, { max: 100, multiline: false })
        : null,
      effectiveFrom: timings.effectiveFrom || referenceDate,
      effectiveTo: timings.effectiveTo || null,
    },
    appointmentRule: {
      mode: sanitizePlainText(input.appointmentRule?.mode || 'unspecified', { max: 60, multiline: false }),
      summary: sanitizePlainText(input.appointmentRule?.summary || '', { max: 400, multiline: false }),
      dailyTokenQuota:
        input.appointmentRule?.dailyTokenQuota === null || input.appointmentRule?.dailyTokenQuota === undefined
          ? null
          : Number(input.appointmentRule.dailyTokenQuota),
    },
    counterStatus,
    counterNotice: sanitizePlainText(input.counterNotice || '', { max: 400, multiline: false }),
    bindingRequirements: Array.isArray(input.bindingRequirements)
      ? input.bindingRequirements.map((x) => sanitizePlainText(x, { max: 240, multiline: false })).filter(Boolean)
      : [],
    explanatoryNotes: Array.isArray(input.explanatoryNotes)
      ? input.explanatoryNotes.map((x) => sanitizePlainText(x, { max: 240, multiline: false })).filter(Boolean)
      : [],
    source: {
      sourceName,
      authority: authCheck.cleanAuthority,
      authorityLevel: input.authorityLevel,
      jurisdiction,
      url: sourceUrl,
      issueDate: source.issueDate,
      lastCheckedAt,
      reviewIntervalDays: interval,
    },
    reviewState: REVIEW_STATES.includes(input.reviewState) ? input.reviewState : 'pending',
    confidenceLevel: input.confidenceLevel || 'partial',
    conflict: input.conflict?.hasConflict
      ? {
          hasConflict: true,
          summary: sanitizePlainText(input.conflict.summary, { max: 300, multiline: false }),
          conflictingSourceName: sanitizePlainText(input.conflict.conflictingSourceName || '', { max: 120, multiline: false }),
          conflictingSourceUrl: safeHttpUrl(input.conflict.conflictingSourceUrl || ''),
          conflictingIssueDate: isValidIsoDate(input.conflict.conflictingIssueDate)
            ? input.conflict.conflictingIssueDate
            : null,
        }
      : null,
    disruptionSummary: {
      verifiedFindingsCount: Number(input.disruptionSummary?.verifiedFindingsCount || 0),
      unverifiedReportCount: Number(input.disruptionSummary?.unverifiedReportCount || 0),
      recentPattern: sanitizePlainText(input.disruptionSummary?.recentPattern || 'No recent disruption reports.', {
        max: 240,
        multiline: false,
      }),
    },
    officialHandoffLinks: (Array.isArray(input.officialHandoffLinks) ? input.officialHandoffLinks : [])
      .map((link) => ({
        label: sanitizePlainText(link?.label || '', { max: 100, multiline: false }),
        url: safeHttpUrl(link?.url || ''),
      }))
      .filter((link) => link.label && link.url),
  };

  normalized.missingFields = computeCompletenessStatus(normalized).missingFields;
  return { ok: true, errors: [], value: normalized };
}

export function computeCompletenessStatus(record) {
  const missingFields = [];
  if (!record?.timings?.lunchBreak) missingFields.push('lunchBreak');
  if (!record?.timings?.tokenIssueWindow) missingFields.push('tokenIssueWindow');
  if (record?.appointmentRule?.dailyTokenQuota === null || record?.appointmentRule?.dailyTokenQuota === undefined) {
    missingFields.push('dailyTokenQuota');
  }
  if (!record?.appointmentRule?.summary) missingFields.push('appointmentRuleSummary');
  if (!Array.isArray(record?.officialHandoffLinks) || record.officialHandoffLinks.length === 0) {
    missingFields.push('officialHandoffLinks');
  }
  if (!record?.officeAddress || record.officeAddress === 'Not published in primary source') {
    missingFields.push('officeAddress');
  }
  return {
    isComplete: missingFields.length === 0,
    missingFields,
  };
}

export function evaluateRecordFreshness(record, nowIso = '2026-12-23T09:00:00.000Z') {
  const intervalDays = Number(
    record?.source?.reviewIntervalDays ??
      AUTHORITY_LEVELS[record?.authorityLevel]?.defaultReviewIntervalDays ??
      14
  );
  const checkedMs = Date.parse(record?.source?.lastCheckedAt || '');
  const nowMs = Date.parse(nowIso);
  if (Number.isNaN(checkedMs) || Number.isNaN(nowMs)) {
    return {
      isStale: true,
      daysSinceChecked: null,
      reviewIntervalDays: intervalDays,
      reviewDueAt: null,
      statusLabel: 'Verification date unavailable',
    };
  }
  const daysSinceChecked = Math.max(0, Math.floor((nowMs - checkedMs) / (24 * 60 * 60 * 1000)));
  const dueMs = checkedMs + intervalDays * 24 * 60 * 60 * 1000;
  const isStale = daysSinceChecked > intervalDays;
  return {
    isStale,
    daysSinceChecked,
    reviewIntervalDays: intervalDays,
    reviewDueAt: new Date(dueMs).toISOString().slice(0, 10),
    statusLabel: isStale
      ? `Stale (${daysSinceChecked}d since last check; review due every ${intervalDays}d)`
      : `Checked ${daysSinceChecked}d ago (review interval ${intervalDays}d)`,
  };
}

export function classifySourceCertainty(record, nowIso) {
  const freshness = evaluateRecordFreshness(record, nowIso);
  const completeness = computeCompletenessStatus(record);
  const hasConflict = Boolean(record?.conflict?.hasConflict);
  const awaitingVerification = record?.reviewState === 'pending' || record?.reviewState === 'correction_needed';

  const uncertaintyBadges = [];
  if (hasConflict) uncertaintyBadges.push('Conflicting primary notices');
  if (freshness.isStale) uncertaintyBadges.push('Stale source — re-verify before visit');
  if (awaitingVerification) uncertaintyBadges.push('Awaiting verification');
  if (completeness.missingFields.length > 0) {
    uncertaintyBadges.push(`Missing fields: ${completeness.missingFields.join(', ')}`);
  }

  let level = 'verified';
  if (hasConflict) level = 'conflicting';
  else if (record?.reviewState === 'rejected' || record?.reviewState === 'retired') level = record.reviewState;
  else if (freshness.isStale) level = 'stale';
  else if (awaitingVerification || completeness.missingFields.length > 0) level = 'partial';

  return {
    level,
    hasConflict,
    isStale: freshness.isStale,
    awaitingVerification,
    missingFields: completeness.missingFields,
    uncertaintyBadges,
    freshness,
  };
}

export function toPublicMonitorRecord(record, nowIso = '2026-12-23T09:00:00.000Z') {
  const certainty = classifySourceCertainty(record, nowIso);
  return {
    id: record.id,
    schemaVersion: record.schemaVersion || MONITOR_SCHEMA_VERSION,
    officeName: record.officeName,
    counterName: record.counterName,
    authorityLevel: record.authorityLevel,
    authorityLabel: AUTHORITY_LEVELS[record.authorityLevel]?.label || record.authorityLevel,
    authority: record.authority,
    jurisdiction: record.jurisdiction,
    district: record.district,
    officeAddress: record.officeAddress,
    timings: { ...record.timings },
    appointmentRule: { ...record.appointmentRule },
    counterStatus: record.counterStatus,
    counterNotice: record.counterNotice,
    bindingRequirements: [...(record.bindingRequirements || [])],
    explanatoryNotes: [...(record.explanatoryNotes || [])],
    source: { ...record.source },
    reviewState: record.reviewState,
    conflict: record.conflict ? { ...record.conflict } : null,
    disruptionSummary: {
      verifiedFindingsCount: Number(record.disruptionSummary?.verifiedFindingsCount || 0),
      unverifiedReportCount: Number(record.disruptionSummary?.unverifiedReportCount || 0),
      recentPattern:
        record.disruptionSummary?.recentPattern ||
        'No repeated disruption pattern logged.',
      disclaimer: 'Resident reports are unverified signals until reviewed against official notices.',
    },
    officialHandoffLinks: [...(record.officialHandoffLinks || [])],
    certainty,
  };
}

export function filterAndSortMonitorRecords(
  records,
  {
    query = '',
    authorityLevel = 'all',
    jurisdiction = 'all',
    activeDate = '',
    counterStatus = 'all',
    reviewState = 'all',
    sortBy = 'relevance',
  } = {},
  nowIso = '2026-12-23T09:00:00.000Z'
) {
  const term = sanitizePlainText(query, { max: 120, multiline: false }).toLowerCase();
  const jur = sanitizePlainText(jurisdiction, { max: 80, multiline: false }).toLowerCase();

  const enriched = [];
  for (const raw of records || []) {
    const pub = toPublicMonitorRecord(raw, nowIso);
    if (authorityLevel && authorityLevel !== 'all' && pub.authorityLevel !== authorityLevel) continue;
    if (jur && jur !== 'all' && pub.jurisdiction.toLowerCase() !== jur && pub.district.toLowerCase() !== jur) continue;

    if (activeDate && isValidIsoDate(activeDate)) {
      const from = pub.timings?.effectiveFrom;
      const to = pub.timings?.effectiveTo;
      if (from && activeDate < from) continue;
      if (to && activeDate > to) continue;
    }

    if (counterStatus && counterStatus !== 'all') {
      if (counterStatus === 'stale_only') {
        if (!pub.certainty.isStale) continue;
      } else if (pub.counterStatus !== counterStatus) {
        continue;
      }
    }

    if (reviewState && reviewState !== 'all') {
      if (reviewState === 'conflicting') {
        if (!pub.certainty.hasConflict) continue;
      } else if (pub.reviewState !== reviewState) {
        continue;
      }
    }

    const matchReasons = [];
    let score = 0;
    if (term) {
      const fields = [
        ['office name', pub.officeName],
        ['counter name', pub.counterName],
        ['authority', pub.authority],
        ['jurisdiction', `${pub.jurisdiction} ${pub.district}`],
        ['appointment rule', pub.appointmentRule?.summary || ''],
        ['counter notice', pub.counterNotice || ''],
        ['record ID', pub.id],
      ];
      for (const [label, value] of fields) {
        if (String(value).toLowerCase().includes(term)) {
          matchReasons.push(`Matched "${term}" in ${label}`);
          score += label === 'office name' || label === 'counter name' ? 3 : 1;
        }
      }
      if (matchReasons.length === 0) continue;
    } else {
      matchReasons.push('Included by active filters');
    }

    if (authorityLevel !== 'all') matchReasons.push(`Authority level: ${AUTHORITY_LEVELS[authorityLevel]?.label}`);
    if (jur !== 'all') matchReasons.push(`Place: ${pub.jurisdiction}`);
    if (activeDate && isValidIsoDate(activeDate)) matchReasons.push(`Effective on ${activeDate}`);
    if (counterStatus !== 'all') matchReasons.push(`Status filter: ${counterStatus}`);
    if (reviewState !== 'all') matchReasons.push(`Review filter: ${reviewState}`);

    enriched.push({ ...pub, matchScore: score, matchReasons });
  }

  const orderingDescriptions = {
    relevance: 'Ordered by search term match count, then most recently checked official source.',
    stalest_first: 'Ordered by stalest verification timestamp first to highlight records needing re-check.',
    most_recent_checked: 'Ordered by most recently verified official source first.',
    disruption_reports: 'Ordered by total verified and unverified disruption report volume (descending).',
    office_name: 'Ordered alphabetically by office name.',
  };

  enriched.sort((a, b) => {
    if (sortBy === 'stalest_first') {
      return Date.parse(a.source.lastCheckedAt) - Date.parse(b.source.lastCheckedAt);
    }
    if (sortBy === 'most_recent_checked') {
      return Date.parse(b.source.lastCheckedAt) - Date.parse(a.source.lastCheckedAt);
    }
    if (sortBy === 'disruption_reports') {
      const aTotal = a.disruptionSummary.verifiedFindingsCount + a.disruptionSummary.unverifiedReportCount;
      const bTotal = b.disruptionSummary.verifiedFindingsCount + b.disruptionSummary.unverifiedReportCount;
      return bTotal - aTotal || a.officeName.localeCompare(b.officeName);
    }
    if (sortBy === 'office_name') {
      return a.officeName.localeCompare(b.officeName);
    }
    return (
      b.matchScore - a.matchScore ||
      Date.parse(b.source.lastCheckedAt) - Date.parse(a.source.lastCheckedAt)
    );
  });

  return {
    items: enriched,
    orderingExplanation: orderingDescriptions[sortBy] || orderingDescriptions.relevance,
  };
}

export function createInitialMonitorState({ now = '2026-12-23T09:00:00.000Z' } = {}) {
  return {
    schemaVersion: MONITOR_SCHEMA_VERSION,
    records: OFFICIAL_RECORD_SEEDS.map((r) => ({ ...r })),
    disruptionReports: [],
    correctionsAndAppeals: [],
    privateDrafts: [],
    auditLog: [
      {
        auditId: 'audit-seed-1',
        schemaVersion: MONITOR_SCHEMA_VERSION,
        timestamp: now,
        actorRole: 'system',
        action: 'seed_initialized',
        targetId: 'registry',
        fromState: null,
        toState: 'seeded',
        reason: 'Initialized primary-source monitor fixtures.',
      },
    ],
  };
}

export function migrateMonitorState(rawState) {
  if (!rawState || typeof rawState !== 'object') {
    fail('INVALID_INPUT', 'State payload must be an object.');
  }
  const version = rawState.schemaVersion || '0.9.0';
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(version)) {
    fail('INVALID_INPUT', `Unsupported schema version "${version}".`);
  }
  if (version === MONITOR_SCHEMA_VERSION) {
    return {
      ...rawState,
      schemaVersion: MONITOR_SCHEMA_VERSION,
      records: Array.isArray(rawState.records) ? rawState.records : [],
      disruptionReports: Array.isArray(rawState.disruptionReports) ? rawState.disruptionReports : [],
      correctionsAndAppeals: Array.isArray(rawState.correctionsAndAppeals) ? rawState.correctionsAndAppeals : [],
      privateDrafts: Array.isArray(rawState.privateDrafts) ? rawState.privateDrafts : [],
      auditLog: Array.isArray(rawState.auditLog) ? rawState.auditLog : [],
    };
  }
  // Upcast 0.9.0 -> 1.0.0 without mutating original object
  return {
    schemaVersion: MONITOR_SCHEMA_VERSION,
    migratedFrom: version,
    records: (rawState.records || []).map((rec) => ({
      ...rec,
      schemaVersion: MONITOR_SCHEMA_VERSION,
      reviewState: REVIEW_STATES.includes(rec.reviewState) ? rec.reviewState : 'pending',
      missingFields: computeCompletenessStatus(rec).missingFields,
    })),
    disruptionReports: Array.isArray(rawState.disruptionReports) ? rawState.disruptionReports : [],
    correctionsAndAppeals: Array.isArray(rawState.correctionsAndAppeals) ? rawState.correctionsAndAppeals : [],
    privateDrafts: Array.isArray(rawState.privateDrafts) ? rawState.privateDrafts : [],
    auditLog: Array.isArray(rawState.auditLog) ? rawState.auditLog : [],
  };
}

export function rollbackMonitorState(v1State, targetVersion = '0.9.0') {
  if (targetVersion !== '0.9.0') {
    fail('INVALID_INPUT', `Cannot roll back to unsupported version "${targetVersion}".`);
  }
  const records = (v1State?.records || []).map((rec) => {
    const copy = { ...rec, schemaVersion: '0.9.0' };
    delete copy.missingFields;
    return copy;
  });
  return {
    schemaVersion: '0.9.0',
    records,
    disruptionReports: Array.isArray(v1State?.disruptionReports) ? v1State.disruptionReports : [],
    correctionsAndAppeals: Array.isArray(v1State?.correctionsAndAppeals) ? v1State.correctionsAndAppeals : [],
    auditLog: Array.isArray(v1State?.auditLog) ? v1State.auditLog : [],
  };
}

function assertModeratorAuthorized(actor, targetJurisdiction) {
  const role = String(actor?.role || '').toLowerCase();
  if (!actor?.actorId) fail('FORBIDDEN', 'Authentication required.');
  if (!ALLOWED_MODERATOR_ROLES.includes(role)) {
    fail('FORBIDDEN', 'Moderator or admin role is required for this operation.');
  }
  const scope = String(actor?.jurisdiction || '*').trim();
  if (scope && scope !== '*' && targetJurisdiction) {
    if (scope.toLowerCase() !== String(targetJurisdiction).trim().toLowerCase()) {
      fail('FORBIDDEN', `Operator jurisdiction "${scope}" cannot modify "${targetJurisdiction}".`);
    }
  }
}

export function ingestMonitorRecord(state, input, actor, { now = '2026-12-23T09:00:00.000Z' } = {}) {
  const referenceDate = now.slice(0, 10);
  const check = validateMonitorRecordInput(input, referenceDate);
  if (!check.ok) fail('INVALID_INPUT', 'Record validation failed.', check.errors);

  assertModeratorAuthorized(actor, check.value.jurisdiction);

  const duplicate = (state.records || []).find((r) => r.id === check.value.id);
  if (duplicate) {
    fail('DUPLICATE', `A source record with stable ID "${check.value.id}" already exists.`);
  }

  const nextRecord = { ...check.value };
  const auditEntry = {
    auditId: `audit-${fnv1aHex(`${nextRecord.id}-${now}`)}-${(state.auditLog || []).length + 1}`,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    timestamp: now,
    actorRole: actor.role,
    action: 'source_ingested',
    targetId: nextRecord.id,
    fromState: null,
    toState: nextRecord.reviewState,
    reason: `Ingested source "${nextRecord.source.sourceName}" (${nextRecord.authorityLevel}).`,
  };

  return {
    record: nextRecord,
    state: {
      ...state,
      records: [nextRecord, ...(state.records || [])],
      auditLog: [auditEntry, ...(state.auditLog || [])],
    },
  };
}

export function transitionSourceReviewState(
  state,
  recordId,
  { nextState, reason = '', resolutionNote = '' },
  actor,
  { now = '2026-12-23T09:00:00.000Z' } = {}
) {
  const idx = (state.records || []).findIndex((r) => r.id === recordId);
  if (idx === -1) fail('NOT_FOUND', `Record "${recordId}" not found.`);

  const target = state.records[idx];
  assertModeratorAuthorized(actor, target.jurisdiction);

  if (!REVIEW_STATES.includes(nextState)) {
    fail('INVALID_INPUT', `Invalid review state "${nextState}".`);
  }
  if (target.reviewState === nextState) {
    fail('NO_CHANGE', `Record is already in state "${nextState}".`);
  }
  const allowed = ALLOWED_REVIEW_TRANSITIONS[target.reviewState] || [];
  if (!allowed.includes(nextState)) {
    fail('INVALID_INPUT', `Transition from "${target.reviewState}" to "${nextState}" is not permitted.`);
  }
  if (nextState === 'approved' && target.conflict?.hasConflict && !resolutionNote) {
    fail(
      'CONFLICT',
      'Cannot approve a record with an unresolved source conflict without a conflict resolution note.'
    );
  }

  const cleanReason = sanitizePlainText(reason || resolutionNote || `Transitioned to ${nextState}`, {
    max: 300,
    multiline: false,
  });
  const pii = hasSensitiveMonitorPii(cleanReason);
  if (pii.hasSensitiveData) {
    fail('INVALID_INPUT', `Moderation reason must not contain PII (${pii.matches.join(', ')}).`);
  }

  const updated = {
    ...target,
    reviewState: nextState,
    conflict:
      nextState === 'approved' && target.conflict?.hasConflict && resolutionNote
        ? {
            ...target.conflict,
            hasConflict: false,
            resolvedNote: sanitizePlainText(resolutionNote, { max: 300, multiline: false }),
          }
        : target.conflict,
    source: {
      ...target.source,
      lastCheckedAt: now,
    },
  };

  const nextRecords = [...state.records];
  nextRecords[idx] = updated;

  const auditEntry = {
    auditId: `audit-${fnv1aHex(`${recordId}-${nextState}-${now}`)}-${(state.auditLog || []).length + 1}`,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    timestamp: now,
    actorRole: actor.role,
    action: 'source_review_transition',
    targetId: recordId,
    fromState: target.reviewState,
    toState: nextState,
    reason: cleanReason,
  };

  return {
    record: updated,
    state: {
      ...state,
      records: nextRecords,
      auditLog: [auditEntry, ...(state.auditLog || [])],
    },
  };
}

export function validateDisruptionReportInput(input, referenceDate = '2026-12-23') {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Disruption report payload must be an object.'], value: null };
  }

  const recordId = sanitizePlainText(input.recordId, { max: 140, multiline: false });
  const visitDate = String(input.visitDate || '').trim();
  const category = String(input.category || '').trim();
  const summary = sanitizePlainText(input.summary || '', { max: 500, multiline: false });

  if (!recordId) errors.push('Target office/counter recordId is required.');
  if (!isValidIsoDate(visitDate)) {
    errors.push('visitDate must be a valid YYYY-MM-DD date.');
  } else if (isValidIsoDate(referenceDate) && visitDate > referenceDate) {
    errors.push('visitDate cannot be in the future.');
  }
  if (!DISRUPTION_CATEGORIES.some((c) => c.id === category)) {
    errors.push('Select a valid service disruption category.');
  }
  if (!summary || summary.length < 10) {
    errors.push('Disruption summary must be at least 10 characters and describe neutral, observable facts.');
  }

  const pii = hasSensitiveMonitorPii({ summary, notes: input.privateNotes });
  if (pii.hasSensitiveData) {
    errors.push(
      `Remove personal or sensitive details (${pii.matches.join(', ')}) before submitting.`
    );
  }

  if (errors.length > 0) {
    return { ok: false, errors, value: null };
  }

  return {
    ok: true,
    errors: [],
    value: {
      recordId,
      visitDate,
      category,
      summary,
      evidenceIndexIds: Array.isArray(input.evidenceIndexIds)
        ? input.evidenceIndexIds.map((id) => sanitizePlainText(id, { max: 64, multiline: false })).filter(Boolean)
        : [],
    },
  };
}

export function submitDisruptionReport(
  state,
  input,
  actor = { actorId: 'citizen_anon', role: 'citizen' },
  { now = '2026-12-23T09:00:00.000Z' } = {}
) {
  const check = validateDisruptionReportInput(input, now.slice(0, 10));
  if (!check.ok) fail('INVALID_INPUT', 'Disruption report validation failed.', check.errors);

  const recIdx = (state.records || []).findIndex((r) => r.id === check.value.recordId);
  if (recIdx === -1) fail('NOT_FOUND', `Office counter record "${check.value.recordId}" not found.`);

  const fingerprint = computeSubmissionFingerprint(check.value);
  const dup = (state.disruptionReports || []).find((r) => r.fingerprint === fingerprint);
  if (dup) {
    fail(
      'DUPLICATE',
      'An identical disruption observation for this office, date, and category was already logged.'
    );
  }

  const reportId = `dr-${fnv1aHex(`${fingerprint}-${now}`)}-${(state.disruptionReports || []).length + 1}`;
  const categoryLabel = DISRUPTION_CATEGORIES.find((c) => c.id === check.value.category)?.label || check.value.category;

  const report = {
    reportId,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    recordId: check.value.recordId,
    ownerId: actor?.actorId || 'citizen_anon',
    fingerprint,
    visitDate: check.value.visitDate,
    category: check.value.category,
    categoryLabel,
    summary: check.value.summary,
    evidenceIndexIds: check.value.evidenceIndexIds,
    verificationStatus: 'unverified_resident_report',
    createdAt: now,
  };

  const target = state.records[recIdx];
  const nextCount = Number(target.disruptionSummary?.unverifiedReportCount || 0) + 1;
  const nextRecords = [...state.records];
  nextRecords[recIdx] = {
    ...target,
    disruptionSummary: {
      ...target.disruptionSummary,
      unverifiedReportCount: nextCount,
      recentPattern: `${nextCount} unverified resident report(s); latest category: ${categoryLabel}.`,
    },
  };

  const auditEntry = {
    auditId: `audit-${fnv1aHex(`${reportId}-${now}`)}`,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    timestamp: now,
    actorRole: actor?.role || 'citizen',
    action: 'disruption_report_logged',
    targetId: check.value.recordId,
    fromState: null,
    toState: 'unverified_resident_report',
    reason: `Anonymized disruption signal logged (${check.value.category}).`,
  };

  return {
    report: toPublicDisruptionSummary(report),
    state: {
      ...state,
      records: nextRecords,
      disruptionReports: [report, ...(state.disruptionReports || [])],
      auditLog: [auditEntry, ...(state.auditLog || [])],
    },
  };
}

export function toPublicDisruptionSummary(report) {
  return {
    reportId: report.reportId,
    recordId: report.recordId,
    visitDate: report.visitDate,
    category: report.category,
    categoryLabel: report.categoryLabel,
    verificationStatus: report.verificationStatus,
    createdAt: report.createdAt,
  };
}

export function submitCorrectionOrAppeal(
  state,
  { targetId, kind = 'correction', message },
  actor = { actorId: 'citizen_anon', role: 'citizen' },
  { now = '2026-12-23T09:00:00.000Z' } = {}
) {
  const cleanTarget = sanitizePlainText(targetId, { max: 140, multiline: false });
  const cleanMsg = sanitizePlainText(message, { max: 500, multiline: false });
  if (!cleanTarget) fail('INVALID_INPUT', 'targetId is required.');
  if (!['correction', 'appeal'].includes(kind)) fail('INVALID_INPUT', 'kind must be correction or appeal.');
  if (!cleanMsg || cleanMsg.length < 8) {
    fail('INVALID_INPUT', 'Correction or appeal note must be at least 8 characters.');
  }

  const pii = hasSensitiveMonitorPii(cleanMsg);
  if (pii.hasSensitiveData) {
    fail('INVALID_INPUT', `Remove personal details (${pii.matches.join(', ')}) from correction/appeal text.`);
  }

  const targetExists =
    (state.records || []).some((r) => r.id === cleanTarget) ||
    (state.disruptionReports || []).some((r) => r.reportId === cleanTarget);
  if (!targetExists) fail('NOT_FOUND', `Target "${cleanTarget}" not found.`);

  const itemId = `ca-${fnv1aHex(`${cleanTarget}-${kind}-${cleanMsg}`)}`;
  if ((state.correctionsAndAppeals || []).some((c) => c.itemId === itemId && c.status === 'open')) {
    fail('DUPLICATE', 'An identical open correction or appeal already exists.');
  }

  const entry = {
    itemId,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    targetId: cleanTarget,
    kind,
    message: cleanMsg,
    status: 'open',
    submittedByRole: actor?.role || 'citizen',
    createdAt: now,
    resolutionNote: null,
    resolvedAt: null,
  };

  const auditEntry = {
    auditId: `audit-${fnv1aHex(`${itemId}-${now}`)}`,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    timestamp: now,
    actorRole: actor?.role || 'citizen',
    action: `${kind}_submitted`,
    targetId: cleanTarget,
    fromState: null,
    toState: 'open',
    reason: `Public ${kind} queued for moderator review.`,
  };

  return {
    item: entry,
    state: {
      ...state,
      correctionsAndAppeals: [entry, ...(state.correctionsAndAppeals || [])],
      auditLog: [auditEntry, ...(state.auditLog || [])],
    },
  };
}

export function resolveCorrectionOrAppeal(
  state,
  itemId,
  { decision, note },
  actor,
  { now = '2026-12-23T09:00:00.000Z' } = {}
) {
  const idx = (state.correctionsAndAppeals || []).findIndex((c) => c.itemId === itemId);
  if (idx === -1) fail('NOT_FOUND', `Correction/appeal "${itemId}" not found.`);

  const item = state.correctionsAndAppeals[idx];
  const record = (state.records || []).find((r) => r.id === item.targetId);
  assertModeratorAuthorized(actor, record?.jurisdiction || '*');

  if (!['accepted', 'rejected'].includes(decision)) {
    fail('INVALID_INPUT', 'decision must be "accepted" or "rejected".');
  }
  const cleanNote = sanitizePlainText(note || '', { max: 300, multiline: false });
  if (!cleanNote) fail('INVALID_INPUT', 'A moderation resolution note is required.');

  const updated = {
    ...item,
    status: decision,
    resolutionNote: cleanNote,
    resolvedAt: now,
  };
  const nextList = [...state.correctionsAndAppeals];
  nextList[idx] = updated;

  const auditEntry = {
    auditId: `audit-${fnv1aHex(`${itemId}-${decision}-${now}`)}`,
    schemaVersion: MONITOR_SCHEMA_VERSION,
    timestamp: now,
    actorRole: actor.role,
    action: `${item.kind}_resolved`,
    targetId: item.targetId,
    fromState: item.status,
    toState: decision,
    reason: cleanNote,
  };

  return {
    item: updated,
    state: {
      ...state,
      correctionsAndAppeals: nextList,
      auditLog: [auditEntry, ...(state.auditLog || [])],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Safe File Validation & Metadata Stripping                           */
/* ------------------------------------------------------------------ */

function stripPngAncillaryChunks(bytes) {
  // Keep PNG signature + critical chunks only (IHDR, PLTE, IDAT, IEND, tRNS)
  const critical = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS']);
  const out = [bytes.slice(0, 8)];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length =
      ((bytes[offset] << 24) |
        (bytes[offset + 1] << 16) |
        (bytes[offset + 2] << 8) |
        bytes[offset + 3]) >>>
      0;
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    );
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > bytes.length) break;
    if (critical.has(type)) {
      out.push(bytes.slice(offset, chunkEnd));
    }
    offset = chunkEnd;
    if (type === 'IEND') break;
  }
  const total = out.reduce((sum, part) => sum + part.length, 0);
  const merged = new Uint8Array(total);
  let pos = 0;
  for (const part of out) {
    merged.set(part, pos);
    pos += part.length;
  }
  return merged;
}

function stripJpegMetadataSegments(bytes) {
  // Keep SOI (FF D8), remove APP1..APP15 (FF E1..FF EF) and COM (FF FE), preserve image stream
  const out = [bytes.slice(0, 2)];
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    if (marker === 0xda) {
      // SOS (Start of Scan): copy remainder of entropy-coded stream verbatim
      out.push(bytes.slice(offset));
      break;
    }
    if (marker === 0xd9) {
      out.push(bytes.slice(offset, offset + 2));
      break;
    }
    const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
    const segEnd = offset + 2 + segLen;
    if (segLen < 2 || segEnd > bytes.length) break;
    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadata) {
      out.push(bytes.slice(offset, segEnd));
    }
    offset = segEnd;
  }
  const total = out.reduce((sum, part) => sum + part.length, 0);
  const merged = new Uint8Array(total);
  let pos = 0;
  for (const part of out) {
    merged.set(part, pos);
    pos += part.length;
  }
  return merged;
}

function hasPrefix(bytes, signature) {
  if (!bytes || bytes.length < signature.length) return false;
  return signature.every((b, idx) => bytes[idx] === b);
}

export async function validateAndStripEvidenceFile(fileInput) {
  if (!fileInput || typeof fileInput !== 'object') {
    return { ok: false, error: 'No file selected.' };
  }
  const name = String(fileInput.name || '');
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  const size = Number(fileInput.size ?? fileInput.bytes?.length ?? 0);

  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, error: 'File is empty.' };
  }
  if (size > MAX_EVIDENCE_BYTES) {
    return {
      ok: false,
      error: `File exceeds maximum allowed size (${Math.round(MAX_EVIDENCE_BYTES / (1024 * 1024))} MB).`,
    };
  }

  const allowedMap = {
    txt: 'text/plain',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    pdf: 'application/pdf',
  };
  if (!Object.hasOwn(allowedMap, ext)) {
    return {
      ok: false,
      error: 'Unsupported file type. Only .txt, .png, .jpg/.jpeg, and .pdf files are permitted.',
    };
  }

  const expectedMime = allowedMap[ext];
  if (fileInput.type && fileInput.type !== expectedMime && !(ext === 'jpg' && fileInput.type === 'image/jpg')) {
    return {
      ok: false,
      error: `Unsupported MIME type "${fileInput.type}". Expected ${expectedMime}.`,
    };
  }

  let bytes;
  if (fileInput.bytes instanceof Uint8Array) {
    bytes = fileInput.bytes;
  } else if (typeof fileInput.arrayBuffer === 'function') {
    bytes = new Uint8Array(await fileInput.arrayBuffer());
  } else {
    return { ok: false, error: 'Unable to read file bytes for validation.' };
  }

  let strippedBytes = bytes;
  let metadataStripped = 'full';
  let strippedDetails = '';
  let residualRisk = 'Original filename and filesystem timestamps discarded. Text or visual pixels may still identify you if they show names, numbers, or faces.';
  let previewSnippet = '';

  if (ext === 'txt') {
    const rawText = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    if (rawText.includes('\u0000') || /<\s*(?:script|html|svg|iframe)\b/i.test(rawText)) {
      return { ok: false, error: 'Text file contains disallowed binary or markup content.' };
    }
    const cleanText = sanitizePlainText(rawText, { max: 16000, multiline: true });
    strippedBytes = new TextEncoder().encode(cleanText);
    strippedDetails = 'UTF-8 normalized; BOM, control characters, markup tags, and filename metadata removed.';
    previewSnippet = cleanText.slice(0, 140);
  } else if (ext === 'png') {
    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (!hasPrefix(bytes, pngSig)) {
      return { ok: false, error: 'File signature does not match PNG format.' };
    }
    strippedBytes = stripPngAncillaryChunks(bytes);
    strippedDetails = 'Removed non-critical PNG text/EXIF/timestamp chunks (tEXt, iTXt, zTXt, eXIf, tIME).';
  } else if (ext === 'jpg' || ext === 'jpeg') {
    if (!hasPrefix(bytes, [0xff, 0xd8, 0xff])) {
      return { ok: false, error: 'File signature does not match JPEG format.' };
    }
    strippedBytes = stripJpegMetadataSegments(bytes);
    strippedDetails = 'Removed JPEG EXIF/XMP/COM metadata segments (APP1-APP15, COM).';
  } else if (ext === 'pdf') {
    if (!hasPrefix(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
      return { ok: false, error: 'File signature does not match PDF format.' };
    }
    metadataStripped = 'partial';
    strippedDetails = 'PDF magic-byte header verified; original filename discarded.';
    residualRisk =
      'Residual risk: PDF internal Info/XMP metadata streams are not rewritten in browser-only mode. Inspect or sanitize PDF properties before sharing externally.';
  }

  const digest = fnv1aHex(strippedBytes);
  return {
    ok: true,
    evidenceId: `ev-${digest}`,
    sanitizedName: `evidence-${digest}.${ext}`,
    mimeType: expectedMime,
    originalSize: size,
    strippedSize: strippedBytes.length,
    sha256Hex: digest,
    metadataStripped,
    strippedDetails,
    residualRisk,
    previewSnippet,
  };
}

/* ------------------------------------------------------------------ */
/* Structured Summary, Checklist Export & Evidence Index               */
/* ------------------------------------------------------------------ */

export function buildStructuredSummary({
  record,
  visitDate = '',
  customNotes = '',
  evidenceItems = [],
  nowIso = '2026-12-23T09:00:00.000Z',
}) {
  if (!record) return null;
  const pub = toPublicMonitorRecord(record, nowIso);
  const cleanNotes = sanitizePlainText(customNotes, { max: 1200, multiline: true });

  return {
    schemaVersion: MONITOR_SCHEMA_VERSION,
    generatedAt: nowIso,
    submissionNotice:
      'PRIVATE PREPARATION SUMMARY — Nothing has been submitted to any government portal or office. Review dates, citations, and personal details before copying or exporting.',
    officeName: pub.officeName,
    counterName: pub.counterName,
    authority: pub.authority,
    authorityLevel: pub.authorityLevel,
    jurisdiction: pub.jurisdiction,
    visitDate: isValidIsoDate(visitDate) ? visitDate : nowIso.slice(0, 10),
    counterStatus: pub.counterStatus,
    publishedTimings: `${pub.timings.workingDays}; ${pub.timings.openTime}-${pub.timings.closeTime}; token window: ${pub.timings.tokenIssueWindow || 'Not published'}`,
    appointmentRequirement: pub.appointmentRule.summary || 'Not published in primary source',
    bindingRequirements: pub.bindingRequirements,
    explanatoryNotes: pub.explanatoryNotes,
    certaintyWarnings: pub.certainty.uncertaintyBadges,
    customNotes: cleanNotes,
    evidenceIndex: evidenceItems.map((ev) => ({
      evidenceId: ev.evidenceId,
      sanitizedName: ev.sanitizedName,
      mimeType: ev.mimeType,
      strippedSize: ev.strippedSize,
      metadataStripped: ev.metadataStripped,
    })),
    sourceCitation: {
      sourceName: pub.source.sourceName,
      authority: pub.source.authority,
      url: pub.source.url,
      issueDate: pub.source.issueDate,
      lastCheckedAt: pub.source.lastCheckedAt,
      reviewState: pub.reviewState,
    },
    officialHandoffLinks: pub.officialHandoffLinks,
  };
}

export function buildChecklistExportText(summary) {
  if (!summary) return '';
  const lines = [
    'PUBLIC OFFICE APPOINTMENT & DISRUPTION CHECKLIST (CIVIC HELP SETU)',
    summary.submissionNotice,
    '',
    `Office: ${summary.officeName}`,
    `Counter: ${summary.counterName}`,
    `Authority: ${summary.authority} (${summary.authorityLevel})`,
    `Jurisdiction: ${summary.jurisdiction}`,
    `Target / Visit Date: ${summary.visitDate}`,
    `Published Timings: ${summary.publishedTimings}`,
    `Appointment / Token Rule: ${summary.appointmentRequirement}`,
    `Counter Status: ${summary.counterStatus}`,
    '',
    'Binding Requirements (Primary Source):',
    ...(summary.bindingRequirements.length
      ? summary.bindingRequirements.map((r) => `  - ${r}`)
      : ['  - None specified in structured summary']),
    '',
    'Explanatory Notes (Non-Binding):',
    ...(summary.explanatoryNotes.length
      ? summary.explanatoryNotes.map((n) => `  - ${n}`)
      : ['  - None']),
    '',
    'Uncertainty / Source Warnings:',
    ...(summary.certaintyWarnings.length
      ? summary.certaintyWarnings.map((w) => `  - ${w}`)
      : ['  - None flagged at last check']),
    '',
    'User Notes (Edited & Reviewed):',
    summary.customNotes || '  (None)',
    '',
    'Private Evidence Index (Metadata Stripped):',
    ...(summary.evidenceIndex.length
      ? summary.evidenceIndex.map(
          (ev) => `  - ${ev.sanitizedName} (${ev.mimeType}, ${ev.strippedSize} bytes, metadata: ${ev.metadataStripped})`
        )
      : ['  - None attached']),
    '',
    'Source Citation & Verification Date:',
    `  Source: ${summary.sourceCitation.sourceName}`,
    `  Authority: ${summary.sourceCitation.authority}`,
    `  URL: ${summary.sourceCitation.url}`,
    `  Issue Date: ${summary.sourceCitation.issueDate}`,
    `  Last Checked: ${summary.sourceCitation.lastCheckedAt}`,
    `  Review State: ${summary.sourceCitation.reviewState}`,
    '',
    'Official External Next-Step Links (Leaving Civic Help Setu):',
    ...(summary.officialHandoffLinks.length
      ? summary.officialHandoffLinks.map((l) => `  - ${l.label}: ${l.url}`)
      : ['  - Verify directly via official department portal']),
  ];
  return lines.join('\n');
}

export function buildEvidenceIndexJson(summary) {
  return JSON.stringify(summary, null, 2);
}

/* ------------------------------------------------------------------ */
/* Account-Scoped Private Storage (Zero Cross-Account Leakage)         */
/* ------------------------------------------------------------------ */

function ownerStorageKey(ownerId) {
  const safeOwner = slugPart(ownerId || 'citizen_anon', 64) || 'citizen_anon';
  return `${PRIVATE_STORAGE_PREFIX}::${safeOwner}`;
}

export function loadPrivateMonitorWorkspace(ownerId, storage) {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!target) {
    return { ok: true, ownerId, drafts: [], evidenceItems: [], retentionDays: DEFAULT_RETENTION_DAYS };
  }
  try {
    const raw = target.getItem(ownerStorageKey(ownerId));
    if (!raw) {
      return { ok: true, ownerId, drafts: [], evidenceItems: [], retentionDays: DEFAULT_RETENTION_DAYS };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.ownerId !== ownerId) {
      return { ok: true, ownerId, drafts: [], evidenceItems: [], retentionDays: DEFAULT_RETENTION_DAYS };
    }
    return {
      ok: true,
      ownerId,
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
      evidenceItems: Array.isArray(parsed.evidenceItems) ? parsed.evidenceItems : [],
      retentionDays: Number(parsed.retentionDays || DEFAULT_RETENTION_DAYS),
    };
  } catch {
    return {
      ok: false,
      ownerId,
      drafts: [],
      evidenceItems: [],
      retentionDays: DEFAULT_RETENTION_DAYS,
      error: 'Saved private workspace could not be parsed.',
    };
  }
}

export function savePrivateMonitorWorkspace(ownerId, payload, storage) {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!target) return { ok: false, error: 'Local storage unavailable.' };
  try {
    target.setItem(
      ownerStorageKey(ownerId),
      JSON.stringify({
        schemaVersion: MONITOR_SCHEMA_VERSION,
        ownerId,
        drafts: Array.isArray(payload?.drafts) ? payload.drafts : [],
        evidenceItems: Array.isArray(payload?.evidenceItems) ? payload.evidenceItems : [],
        retentionDays: DEFAULT_RETENTION_DAYS,
      })
    );
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save private workspace locally.' };
  }
}

export function clearPrivateMonitorWorkspace(ownerId, storage) {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!target) return { ok: false };
  try {
    target.removeItem(ownerStorageKey(ownerId));
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

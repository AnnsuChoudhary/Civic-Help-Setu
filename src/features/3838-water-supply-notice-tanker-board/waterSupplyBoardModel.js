/**
 * Reusable jurisdiction-aware data model, provenance validator, conflict/duplicate/stale-link
 * evaluator, privacy-by-default sensitive-input guard, service-gap aggregator, and
 * printable evidence summary builder for Issue #3838:
 * Public Water Supply Interruption Notice and Tanker Allocation Transparency Board.
 *
 * Explicit non-claims:
 *  - Never guarantees tanker dispatch, water potability, fee waiver, or legal/eligibility outcomes.
 *  - Never uses live vehicle GPS or fabricates delivery ETAs or unverified supply statuses.
 *  - Separates official government notices/rules from citizen-reported observations.
 */

import {
  validateJurisdiction,
  getApplicabilityLabel,
  getApplicabilityDetails,
} from '../../services/jurisdictionService.js';
import { isOfficialSource } from '../../services/correctionBannerService.js';
import { isRealDate, FORBIDDEN_TANKER_FIELDS } from '../../data/waterTankerContract.js';
import { redactPersonalData, minimizeForExternal } from '../../utils/dataMinimization.js';

export const BOARD_SCHEMA_VERSION = 1;
export const SUPPRESSION_THRESHOLD = 5;
export const DEFAULT_NOTICE_STALE_HOURS = 48;

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'institutional',
]);

export const SERVICE_TYPES = Object.freeze([
  'piped_interruption',
  'emergency_tanker',
  'paid_tanker',
  'standpost_refill',
  'water_quality_advisory',
]);

export const NOTICE_KINDS = Object.freeze([
  'outage',
  'restoration',
  'tanker_roster',
  'quality_advisory',
]);

export const DATA_STATUSES = Object.freeze([
  'supported',
  'missing',
  'conflicting',
  'unverified',
  'unavailable',
]);

export const LINK_STATUSES = Object.freeze(['active', 'stale', 'broken', 'unverified']);

export const JOURNEY_STAGES = Object.freeze([
  'check_notice',
  'verify_rules',
  'prepare_documents',
  'log_booking',
  'track_delivery',
  'report_or_escalate',
]);

export const PROGRESS_STATUSES = Object.freeze([
  'not_started',
  'in_progress',
  'awaiting_tanker',
  'delivered',
  'missed_observed',
  'escalated_externally',
]);

export const REPORT_CATEGORIES = Object.freeze([
  'missed_delivery',
  'short_quantity',
  'tariff_overcharge',
  'outage_notice_correction',
  'stale_or_broken_link',
  'conflicting_rule_discrepancy',
  'booking_channel_broken',
  'unnotified_service_denial',
  'general_correction',
]);

export const REVIEW_DECISIONS = Object.freeze([
  'pending_review',
  'approved',
  'needs_correction',
  'rejected',
  'retired',
]);

export const DEFAULT_RULE_FRESHNESS_DAYS = Object.freeze({
  schedule: 30,
  helpline: 60,
  tariff: 90,
  charter: 180,
});

const HOUR_MS = 3600000;
const DAY_MS = 86400000;
const ISO_ZONE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_RE = /^(?:20\d{2}|20\d{2}-\d{2})$/;

const OTP_OR_SECRET_PATTERNS = [
  { code: 'otp', label: 'OTP / verification PIN', re: /\b(?:otp|one[\s-]?time[\s-]?password|upi[\s-]?pin|cvv|mpin)\b/i },
  { code: 'password', label: 'password or credential', re: /\b(?:password|passcode|secret[\s_-]?key|auth[\s_-]?token)\b/i },
  { code: 'aadhaar', label: 'Aadhaar-like 12-digit ID', re: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'pan', label: 'PAN identifier', re: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { code: 'phone', label: 'personal phone number', re: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { code: 'email', label: 'email address', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/ },
  { code: 'door_number', label: 'exact flat/house/door number', re: /\b(?:flat|house|door|plot)\s*(?:no\.?|#)?\s*[a-z0-9/-]{1,12}\b/i },
  { code: 'bank', label: 'bank / IFSC / card reference', re: /\b(?:ifsc\s*[:=]?\s*[A-Z]{4}0[A-Z0-9]{6}|bank\s*account)\b/i },
];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const parseZoneTs = (v) => (typeof v === 'string' && ISO_ZONE_RE.test(v.trim()) ? Date.parse(v.trim()) : Number.NaN);
const areaKey = (v) => text(v).toLowerCase().replace(/\s+/g, ' ');

export function isOfficialWaterUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.username || parsed.password) return false;
    return isOfficialSource(parsed.href);
  } catch {
    return false;
  }
}

function scanForbiddenFields(node, path, errors) {
  if (Array.isArray(node)) {
    node.forEach((item, idx) => scanForbiddenFields(item, `${path}[${idx}]`, errors));
    return;
  }
  if (!isObject(node)) return;
  for (const [key, val] of Object.entries(node)) {
    const nextPath = path ? `${path}.${key}` : key;
    if (FORBIDDEN_TANKER_FIELDS.includes(key)) {
      errors.push(`${nextPath}: forbidden field by privacy or anti-speculation policy.`);
    }
    scanForbiddenFields(val, nextPath, errors);
  }
}

/**
 * Validates an official source provenance block, including URL safety, issuing office,
 * verification timestamp, and optional link status.
 */
export function validateSourceProvenance(source, { now = Date.now(), label = 'source' } = {}) {
  const errors = [];
  if (!isObject(source)) {
    return [`${label}: source metadata object is required.`];
  }
  if (!text(source.sourceTitle)) errors.push(`${label}.sourceTitle: source title is required.`);
  if (!text(source.issuingAuthority)) errors.push(`${label}.issuingAuthority: issuing authority is required.`);
  if (!isOfficialWaterUrl(source.sourceUrl)) {
    errors.push(`${label}.sourceUrl: must be an https:// link on an official .gov.in or .nic.in domain.`);
  }
  if (source.linkStatus !== undefined && !LINK_STATUSES.includes(source.linkStatus)) {
    errors.push(`${label}.linkStatus: must be one of ${LINK_STATUSES.join(', ')}.`);
  }
  if (source.publishedAt !== undefined && source.publishedAt !== null) {
    const pubMs = parseZoneTs(source.publishedAt);
    if (Number.isNaN(pubMs) && !isRealDate(source.publishedAt)) {
      errors.push(`${label}.publishedAt: must be a valid YYYY-MM-DD or timezone-aware ISO timestamp.`);
    }
  }
  const verifiedMs = parseZoneTs(source.verifiedAt);
  if (Number.isNaN(verifiedMs)) {
    errors.push(`${label}.verifiedAt: timezone-aware ISO verification timestamp is required.`);
  } else if (verifiedMs > now + DAY_MS) {
    errors.push(`${label}.verifiedAt: verification timestamp cannot be in the future.`);
  }
  return errors;
}

/**
 * Evaluates source freshness, expiry, and link availability without ever treating
 * stale, broken, expired, or unverified links as current verified facts.
 */
export function evaluateSourceStatus(
  source,
  { now = Date.now(), freshnessDays = 90, expiresAt = null } = {}
) {
  const linkStatus = source?.linkStatus || 'active';
  const verifiedMs = parseZoneTs(source?.verifiedAt);
  const expiryMs = expiresAt ? parseZoneTs(expiresAt) : Number.NaN;

  if (Number.isFinite(expiryMs) && expiryMs <= now) {
    return {
      status: 'expired',
      isCurrent: false,
      label: 'Expired source or notice window',
      warning: 'The effective or expiry deadline has passed. Confirm current orders directly with the authority.',
    };
  }
  if (linkStatus === 'broken') {
    return {
      status: 'broken_link',
      isCurrent: false,
      label: 'Broken / unreachable source link',
      warning: 'The linked official source returned unreachable or moved during verification. Do not rely on cached details alone.',
    };
  }
  if (Number.isNaN(verifiedMs) || verifiedMs > now + DAY_MS || linkStatus === 'unverified') {
    return {
      status: 'unverified',
      isCurrent: false,
      label: 'Unverified verification timestamp',
      warning: 'Source timestamp is missing, invalid, or unverified. Confirm directly with the official water board.',
    };
  }

  const ageMs = Math.max(0, now - verifiedMs);
  const ageDays = Math.floor(ageMs / DAY_MS);
  const maxDays = Number.isInteger(source?.freshnessDays) && source.freshnessDays > 0
    ? source.freshnessDays
    : freshnessDays;

  if (linkStatus === 'stale' || ageMs > maxDays * DAY_MS) {
    return {
      status: 'stale',
      ageDays,
      maxDays,
      isCurrent: false,
      label: `Stale link / check (${ageDays}d old; limit ${maxDays}d)`,
      warning: `Source was last checked ${ageDays} days ago (exceeding ${maxDays}-day check window). Verify before acting.`,
    };
  }

  return {
    status: 'current',
    ageDays,
    maxDays,
    isCurrent: true,
    label: `Verified ${ageDays}d ago`,
    warning: null,
  };
}

/**
 * Validates a jurisdiction-aware water service & tanker rule record.
 * Links booking rules, fees, statuses, and procedures to official sources & verification timestamps.
 */
export function validateServiceRuleRecord(record, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(record)) return ['Record must be an object.'];
  scanForbiddenFields(record, '', errors);

  if (!text(record.id) || !SLUG_RE.test(record.id)) {
    errors.push('id: lowercase kebab-case identifier is required.');
  }
  if (!text(record.authorityId) || !SLUG_RE.test(record.authorityId)) {
    errors.push('authorityId: lowercase kebab-case authority identifier is required.');
  }
  if (!text(record.authorityName)) errors.push('authorityName: authority name is required.');
  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`authorityLevel: must be one of ${AUTHORITY_LEVELS.join(', ')}.`);
  }
  if (!SERVICE_TYPES.includes(record.serviceType)) {
    errors.push(`serviceType: must be one of ${SERVICE_TYPES.join(', ')}.`);
  }
  if (!DATA_STATUSES.includes(record.dataStatus)) {
    errors.push(`dataStatus: must be one of ${DATA_STATUSES.join(', ')}.`);
  }
  if (!text(record.tariffYear) || !YEAR_RE.test(record.tariffYear.trim())) {
    errors.push('tariffYear: visible scheme/tariff year (e.g. "2026" or "2026-27") is required.');
  }
  if (!isRealDate(record.effectiveFrom)) {
    errors.push('effectiveFrom: valid YYYY-MM-DD effective start date is required.');
  }
  if (record.effectiveTo !== null && record.effectiveTo !== undefined) {
    if (!isRealDate(record.effectiveTo)) {
      errors.push('effectiveTo: must be null or a valid YYYY-MM-DD date.');
    } else if (isRealDate(record.effectiveFrom) && record.effectiveTo < record.effectiveFrom) {
      errors.push('effectiveTo: cannot precede effectiveFrom.');
    }
  }

  for (const jErr of validateJurisdiction(record.jurisdiction)) {
    errors.push(`jurisdiction: ${jErr}`);
  }
  if (!Array.isArray(record.wards) || record.wards.length === 0) {
    errors.push('wards: at least one ward or locality coverage entry is required.');
  }

  if (!isObject(record.feeRule)) {
    errors.push('feeRule: fee rule object is required.');
  } else {
    if (typeof record.feeRule.rateInr !== 'number' || record.feeRule.rateInr < 0) {
      errors.push('feeRule.rateInr: non-negative statutory rate is required.');
    }
    if (typeof record.feeRule.capacityLitres !== 'number' || record.feeRule.capacityLitres <= 0) {
      errors.push('feeRule.capacityLitres: positive capacity in litres is required.');
    }
    if (!text(record.feeRule.freeQuotaRule)) {
      errors.push('feeRule.freeQuotaRule: free supply criteria or unavailable notice is required.');
    }
    errors.push(...validateSourceProvenance(record.feeRule.source, { now, label: 'feeRule.source' }));
  }

  if (!isObject(record.bookingRule)) {
    errors.push('bookingRule: booking rule object is required.');
  } else {
    if (!text(record.bookingRule.summary)) errors.push('bookingRule.summary: rule summary is required.');
    if (typeof record.bookingRule.consumerIdRequired !== 'boolean') {
      errors.push('bookingRule.consumerIdRequired: boolean flag is required.');
    }
    errors.push(...validateSourceProvenance(record.bookingRule.source, { now, label: 'bookingRule.source' }));
  }

  if (!Array.isArray(record.procedures) || record.procedures.length === 0) {
    errors.push('procedures: at least one source-linked procedural step is required.');
  } else {
    record.procedures.forEach((step, idx) => {
      if (!isObject(step) || !text(step.title) || !text(step.plainTitle)) {
        errors.push(`procedures[${idx}]: title and plainTitle are required.`);
      }
      errors.push(...validateSourceProvenance(step?.source, { now, label: `procedures[${idx}].source` }));
    });
  }

  errors.push(...validateSourceProvenance(record.source, { now, label: 'source' }));

  if (!Array.isArray(record.correctionHistory)) {
    errors.push('correctionHistory: auditable correction history array is required.');
  }

  return errors;
}

/**
 * Validates a jurisdiction-aware water supply interruption or tanker allocation notice.
 */
export function validateInterruptionNotice(notice, { now = Date.now() } = {}) {
  const errors = [];
  if (!isObject(notice)) return ['Notice must be an object.'];
  scanForbiddenFields(notice, '', errors);

  if (!text(notice.id) || !SLUG_RE.test(notice.id)) {
    errors.push('id: lowercase kebab-case notice ID is required.');
  }
  if (!text(notice.authorityId) || !SLUG_RE.test(notice.authorityId)) {
    errors.push('authorityId: lowercase kebab-case authorityId is required.');
  }
  if (!NOTICE_KINDS.includes(notice.kind)) {
    errors.push(`kind: must be one of ${NOTICE_KINDS.join(', ')}.`);
  }
  if (!text(notice.noticeYear) || !YEAR_RE.test(notice.noticeYear.trim())) {
    errors.push('noticeYear: visible notice/scheme year is required.');
  }
  for (const jErr of validateJurisdiction(notice.jurisdiction)) {
    errors.push(`jurisdiction: ${jErr}`);
  }
  if (!Array.isArray(notice.affectedWards) || notice.affectedWards.length === 0) {
    errors.push('affectedWards: at least one affected ward or locality is required.');
  }
  if (!text(notice.message)) {
    errors.push('message: verbatim official notice summary is required.');
  }
  if (!DATA_STATUSES.includes(notice.dataStatus)) {
    errors.push(`dataStatus: must be one of ${DATA_STATUSES.join(', ')}.`);
  }
  if (!Number.isInteger(notice.revision) || notice.revision < 1) {
    errors.push('revision: positive integer revision is required.');
  }

  const issuedMs = parseZoneTs(notice.issuedAt);
  const fromMs = parseZoneTs(notice.effectiveFrom);
  const toMs = parseZoneTs(notice.effectiveTo);
  if (Number.isNaN(issuedMs)) errors.push('issuedAt: timezone-aware ISO timestamp is required.');
  else if (issuedMs > now + DAY_MS) errors.push('issuedAt: cannot be in the future.');
  if (Number.isNaN(fromMs)) errors.push('effectiveFrom: timezone-aware ISO timestamp is required.');
  if (Number.isNaN(toMs)) errors.push('effectiveTo: timezone-aware ISO timestamp is required.');
  else if (!Number.isNaN(fromMs) && toMs <= fromMs) {
    errors.push('effectiveTo: must be strictly later than effectiveFrom.');
  }

  errors.push(...validateSourceProvenance(notice.source, { now, label: 'source' }));

  if (!Array.isArray(notice.correctionHistory)) {
    errors.push('correctionHistory: auditable correction history array is required.');
  }

  return errors;
}

/**
 * Evaluates notice lifecycle (current, archived because corrected/expired, rejected, stale, or unavailable),
 * and detects cross-source conflicts across notices and service rules.
 */
export function buildBoardSnapshot(
  { services = [], notices = [] } = {},
  { now = Date.now(), noticeStaleHours = DEFAULT_NOTICE_STALE_HOURS } = {}
) {
  const validServices = [];
  const rejectedServices = [];
  const seenServiceIds = new Set();
  const duplicateServices = [];

  for (const svc of services) {
    const errs = validateServiceRuleRecord(svc, { now });
    if (errs.length > 0) {
      rejectedServices.push({ id: svc?.id || null, errors: errs, record: svc });
      continue;
    }
    if (seenServiceIds.has(svc.id)) {
      duplicateServices.push({ id: svc.id, reason: 'Duplicate service record ID skipped.' });
      continue;
    }
    seenServiceIds.add(svc.id);
    const sourceStatus = evaluateSourceStatus(svc.source, {
      now,
      freshnessDays: svc.source?.freshnessDays || DEFAULT_RULE_FRESHNESS_DAYS.tariff,
      expiresAt: svc.effectiveTo ? `${svc.effectiveTo}T23:59:59Z` : null,
    });
    const feeStatus = evaluateSourceStatus(svc.feeRule.source, {
      now,
      freshnessDays: svc.feeRule.source?.freshnessDays || DEFAULT_RULE_FRESHNESS_DAYS.tariff,
    });
    validServices.push({
      ...svc,
      jurisdictionLabel: getApplicabilityLabel(svc),
      jurisdictionDetails: getApplicabilityDetails(svc),
      sourceEvaluation: sourceStatus,
      feeEvaluation: feeStatus,
    });
  }

  const validNotices = [];
  const rejectedNotices = [];
  const seenNoticeIds = new Set();
  const duplicateNotices = [];

  for (const notice of notices) {
    const errs = validateInterruptionNotice(notice, { now });
    if (errs.length > 0) {
      rejectedNotices.push({ id: notice?.id || null, errors: errs, record: notice });
      continue;
    }
    if (seenNoticeIds.has(notice.id)) {
      duplicateNotices.push({ id: notice.id, reason: 'Duplicate notice ID skipped.' });
      continue;
    }
    seenNoticeIds.add(notice.id);
    validNotices.push(notice);
  }

  const correctedBy = new Map(
    validNotices.filter((n) => text(n.corrects)).map((n) => [n.corrects, n])
  );

  const currentNotices = [];
  const archivedNotices = [];

  [...validNotices]
    .sort((a, b) => parseZoneTs(b.issuedAt) - parseZoneTs(a.issuedAt))
    .forEach((notice) => {
      const replacement = correctedBy.get(notice.id);
      const effectiveToMs = parseZoneTs(notice.effectiveTo);
      const issuedMs = parseZoneTs(notice.issuedAt);
      const sourceEval = evaluateSourceStatus(notice.source, {
        now,
        freshnessDays: notice.source?.freshnessDays || 7,
        expiresAt: notice.effectiveTo,
      });

      const enriched = {
        ...notice,
        jurisdictionLabel: getApplicabilityLabel(notice),
        jurisdictionDetails: getApplicabilityDetails(notice),
        sourceEvaluation: sourceEval,
        isChangedNotice: Boolean(text(notice.corrects)),
      };

      if (replacement) {
        archivedNotices.push({
          ...enriched,
          archivedBecause: 'corrected',
          supersededById: replacement.id,
        });
      } else if (effectiveToMs <= now) {
        archivedNotices.push({
          ...enriched,
          archivedBecause: 'expired',
        });
      } else {
        const noticeAgeHours = Math.max(0, (now - issuedMs) / HOUR_MS);
        const staleNotice =
          noticeAgeHours > noticeStaleHours ||
          sourceEval.status === 'stale' ||
          sourceEval.status === 'broken_link' ||
          sourceEval.status === 'unverified';
        currentNotices.push({
          ...enriched,
          stale: staleNotice,
        });
      }
    });

  const conflicts = detectBoardConflicts({ services: validServices, currentNotices });

  return {
    services: validServices,
    rejectedServices,
    duplicateServices,
    currentNotices,
    archivedNotices,
    rejectedNotices,
    duplicateNotices,
    conflicts,
  };
}

/**
 * Detects cross-source notice disagreements (outage vs restoration or mismatched quality advisories
 * for the same ward/jurisdiction) and conflicting fee/service rules for the same authority/ward.
 */
export function detectBoardConflicts({ services = [], currentNotices = [] } = {}) {
  const conflicts = [];

  currentNotices.forEach((a, i) => {
    currentNotices.slice(i + 1).forEach((b) => {
      if (a.source?.sourceUrl === b.source?.sourceUrl) return;
      const sameState =
        areaKey(a.jurisdiction?.states?.[0]) === areaKey(b.jurisdiction?.states?.[0]);
      if (!sameState) return;
      const bWards = new Set((b.affectedWards || []).map(areaKey));
      const sharedWards = (a.affectedWards || []).filter((w) => bWards.has(areaKey(w)));
      if (sharedWards.length === 0) return;

      const pairKinds = [a.kind, b.kind].sort().join(',');
      const supplyDisagreement = pairKinds === 'outage,restoration';
      const qualityDisagreement =
        a.kind === 'quality_advisory' &&
        b.kind === 'quality_advisory' &&
        areaKey(a.message) !== areaKey(b.message);

      if (supplyDisagreement || qualityDisagreement) {
        conflicts.push({
          type: supplyDisagreement ? 'supply_status_conflict' : 'quality_wording_conflict',
          jurisdictionLabel: a.jurisdictionLabel || a.jurisdiction?.localBody || 'Municipal Ward',
          wards: sharedWards,
          recordIds: [a.id, b.id],
          sources: [a.source?.sourceTitle, b.source?.sourceTitle],
          summary: supplyDisagreement
            ? `Different official sources disagree on outage vs restoration for ${sharedWards.join(', ')}. Both notices are displayed; verify before relying on either.`
            : `Official quality advisories carry differing wording for ${sharedWards.join(', ')}. Confirm with the issuing water board.`,
        });
      }
    });
  });

  services.forEach((a, i) => {
    services.slice(i + 1).forEach((b) => {
      if (a.authorityId !== b.authorityId || a.serviceType !== b.serviceType) return;
      if (a.feeRule?.rateInr !== b.feeRule?.rateInr || a.feeRule?.capacityLitres !== b.feeRule?.capacityLitres) {
        conflicts.push({
          type: 'fee_rule_conflict',
          jurisdictionLabel: a.jurisdictionLabel || a.authorityName,
          wards: a.wards || [],
          recordIds: [a.id, b.id],
          sources: [a.feeRule?.source?.sourceTitle, b.feeRule?.source?.sourceTitle],
          summary: `Conflicting statutory tanker tariff rules found for ${a.authorityName} (${a.tariffYear} vs ${b.tariffYear}): ₹${a.feeRule?.rateInr} vs ₹${b.feeRule?.rateInr}. Confirm with the authority before paying.`,
        });
      }
    });
  });

  return conflicts;
}

/**
 * Safely imports incoming notice or service records without silent overwrites.
 */
export function importBoardRecords(existing = [], incoming = [], { kind = 'notice', now = Date.now() } = {}) {
  const validator = kind === 'service' ? validateServiceRuleRecord : validateInterruptionNotice;
  const byId = new Map(existing.filter((item) => item?.id).map((item) => [item.id, item]));
  const accepted = [];
  const rejected = [];
  const duplicates = [];
  const conflicts = [];

  incoming.forEach((item, index) => {
    const errors = validator(item, { now });
    if (errors.length > 0) {
      rejected.push({ index, id: item?.id || null, errors });
      return;
    }
    if (byId.has(item.id)) {
      const prior = byId.get(item.id);
      const differs =
        kind === 'service'
          ? prior.feeRule?.rateInr !== item.feeRule?.rateInr ||
            prior.source?.sourceUrl !== item.source?.sourceUrl
          : areaKey(prior.message) !== areaKey(item.message) ||
            prior.effectiveTo !== item.effectiveTo ||
            prior.source?.sourceUrl !== item.source?.sourceUrl;
      if (differs) {
        conflicts.push({ index, id: item.id, reason: 'Conflicting record content for existing ID.' });
      } else {
        duplicates.push({ index, id: item.id, reason: 'Exact duplicate ID skipped.' });
      }
      return;
    }
    byId.set(item.id, item);
    accepted.push(item);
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
 * Privacy-by-default sensitive-data scanner. Rejects OTPs, passwords, Aadhaar, PAN,
 * phone numbers, emails, bank details, and exact flat/house/door numbers.
 */
export function scanSensitiveWaterInput(input) {
  const value = typeof input === 'string' ? input : '';
  if (!value.trim()) return { ok: true, matches: [] };
  const matches = [];
  for (const rule of OTP_OR_SECRET_PATTERNS) {
    if (rule.re.test(value)) {
      matches.push({ code: rule.code, label: rule.label });
    }
  }
  return { ok: matches.length === 0, matches };
}

/**
 * Masks location strings for printable/shareable summaries so exact residential door/flat
 * numbers and personal markers never appear.
 */
export function maskLocationText(rawLandmark, ward = '', authorityLabel = '') {
  const cleaned = minimizeForExternal(rawLandmark || '');
  const masked = cleaned
    .replace(/\b(?:flat|house|door|plot)\s*(?:no\.?|#)?\s*[a-z0-9/-]{1,12}\b/gi, '[Unit Masked]')
    .trim();
  const base = masked || 'Ward / Locality only';
  return [base, ward, authorityLabel].filter(Boolean).join(' • ');
}

/**
 * Builds privacy-safe service gap summaries from raw/aggregate observation counts.
 * Enforces suppression threshold (< 5) and separates reported observations from official findings.
 */
export function buildServiceGapSummary(aggregates = [], { threshold = SUPPRESSION_THRESHOLD } = {}) {
  const rows = [];
  let suppressedCount = 0;
  let totalReported = 0;

  for (const entry of aggregates) {
    if (!entry || typeof entry !== 'object') continue;
    const count = Number.isFinite(entry.count) ? Math.max(0, Math.floor(entry.count)) : 0;
    totalReported += count;
    const isSuppressed = count > 0 && count < threshold;
    if (isSuppressed) suppressedCount += 1;

    rows.push({
      authorityId: text(entry.authorityId) || 'unknown',
      ward: text(entry.ward) || 'Unspecified ward',
      category: text(entry.category || entry.reportType) || 'missed_delivery',
      jurisdictionLabel: text(entry.jurisdictionLabel) || 'Municipal ward',
      tariffYear: text(entry.tariffYear) || 'Current cycle',
      count: isSuppressed ? null : count,
      suppressed: isSuppressed,
      countDisplay:
        count === 0
          ? '0 recorded'
          : isSuppressed
            ? `Fewer than ${threshold} (suppressed for privacy)`
            : `${count} citizen observation(s)`,
      classificationLabel: 'Citizen-reported observation — not a verified municipal finding',
    });
  }

  return {
    threshold,
    totalReported,
    suppressedCount,
    rows,
    disclaimer:
      `Gap summaries reflect unverified citizen observations aggregated by ward. Counts below ${threshold} are suppressed to protect privacy and never prove service failure or entitlement.`,
  };
}

/**
 * Computes a deterministic source revision signature for a notice + service pair so
 * restored private drafts can detect changed official rules and reset stale checks.
 */
export function computeBoardRevisionSignature(service, notice = null) {
  return JSON.stringify({
    serviceId: service?.id || null,
    tariffYear: service?.tariffYear || null,
    effectiveFrom: service?.effectiveFrom || null,
    effectiveTo: service?.effectiveTo || null,
    rateInr: service?.feeRule?.rateInr ?? null,
    serviceVerifiedAt: service?.source?.verifiedAt || null,
    noticeId: notice?.id || null,
    noticeRevision: notice?.revision ?? null,
    noticeVerifiedAt: notice?.source?.verifiedAt || null,
  });
}

export function createInitialPrivateProgress(service = null, notice = null) {
  return {
    schema: BOARD_SCHEMA_VERSION,
    serviceId: service?.id || '',
    noticeId: notice?.id || '',
    revisionSignature: computeBoardRevisionSignature(service, notice),
    stage: 'check_notice',
    progressStatus: 'not_started',
    checkedDocs: [],
    bookingRef: '',
    localityLandmark: '',
    selectedWard: notice?.affectedWards?.[0] || service?.wards?.[0] || '',
    privateNotes: '',
    updatedAt: null,
  };
}

export function exportPrivateDraftJson(progress, service, notice = null) {
  return JSON.stringify(
    {
      schema: BOARD_SCHEMA_VERSION,
      serviceId: service?.id || progress?.serviceId || '',
      noticeId: notice?.id || progress?.noticeId || '',
      revisionSignature: computeBoardRevisionSignature(service, notice),
      stage: JOURNEY_STAGES.includes(progress?.stage) ? progress.stage : 'check_notice',
      progressStatus: PROGRESS_STATUSES.includes(progress?.progressStatus)
        ? progress.progressStatus
        : 'not_started',
      checkedDocs: Array.isArray(progress?.checkedDocs) ? [...progress.checkedDocs] : [],
      bookingRef: text(progress?.bookingRef),
      localityLandmark: text(progress?.localityLandmark),
      selectedWard: text(progress?.selectedWard),
      privateNotes: text(progress?.privateNotes).slice(0, 800),
    },
    null,
    2
  );
}

export function importPrivateDraftJson(rawText, service, notice = null) {
  const parsed = JSON.parse(rawText);
  if (!isObject(parsed) || parsed.schema !== BOARD_SCHEMA_VERSION) {
    throw new Error('Unsupported draft schema.');
  }
  if (parsed.serviceId !== (service?.id || '')) {
    throw new Error('Draft belongs to a different water authority or service.');
  }
  const sensitiveCheck = scanSensitiveWaterInput(
    `${parsed.bookingRef || ''} ${parsed.localityLandmark || ''} ${parsed.privateNotes || ''}`
  );
  if (!sensitiveCheck.ok) {
    throw new Error('Draft contains sensitive identifiers or credentials and cannot be imported.');
  }

  const currentSig = computeBoardRevisionSignature(service, notice);
  const sourceChanged = parsed.revisionSignature !== currentSig;

  return {
    sourceChanged,
    progress: {
      schema: BOARD_SCHEMA_VERSION,
      serviceId: parsed.serviceId,
      noticeId: sourceChanged ? notice?.id || '' : parsed.noticeId || '',
      revisionSignature: currentSig,
      stage: sourceChanged
        ? 'check_notice'
        : JOURNEY_STAGES.includes(parsed.stage)
          ? parsed.stage
          : 'check_notice',
      progressStatus: sourceChanged
        ? 'not_started'
        : PROGRESS_STATUSES.includes(parsed.progressStatus)
          ? parsed.progressStatus
          : 'not_started',
      checkedDocs: sourceChanged ? [] : Array.isArray(parsed.checkedDocs) ? parsed.checkedDocs : [],
      bookingRef: text(parsed.bookingRef),
      localityLandmark: text(parsed.localityLandmark),
      selectedWard: text(parsed.selectedWard),
      privateNotes: text(parsed.privateNotes).slice(0, 800),
      updatedAt: null,
    },
  };
}

/**
 * Generates a printable, privacy-safe request & evidence summary.
 * Excludes raw private scratch notes and masks any unit/personal markers.
 */
export function buildPrintableSummaryText({
  service,
  notice = null,
  progress,
  now = new Date(),
}) {
  const timestamp = (now instanceof Date ? now : new Date(now)).toISOString();
  const jurisdiction = service ? getApplicabilityLabel(service) : 'Unspecified jurisdiction';
  const maskedPlace = maskLocationText(
    progress?.localityLandmark,
    progress?.selectedWard || service?.wards?.[0],
    service?.authorityName
  );
  const checkedItems = Array.isArray(progress?.checkedDocs) ? progress.checkedDocs : [];
  const docLines = (service?.procedures || []).map((step, idx) => {
    const done = checkedItems.includes(step.id || idx);
    return `  [${done ? 'x' : ' '}] ${step.title} (Source verified: ${step.source?.verifiedAt || 'Unknown'})`;
  });

  return [
    'WATER SUPPLY INTERRUPTION & TANKER REQUEST EVIDENCE SUMMARY',
    'Status: Citizen-prepared summary — NOT an official government filing or verified finding.',
    `Generated: ${timestamp}`,
    '',
    'JURISDICTION & APPLICABLE CYCLE',
    `- Jurisdiction: ${jurisdiction}`,
    `- Authority: ${service?.authorityName || 'Unavailable'} (${service?.authorityId || 'unknown'})`,
    `- Tariff / Scheme Year: ${service?.tariffYear || 'Unavailable'}`,
    `- Effective Window: ${service?.effectiveFrom || 'Unknown'} to ${service?.effectiveTo || 'Ongoing / Check official notice'}`,
    `- Statutory Fee Rule: ₹${service?.feeRule?.rateInr ?? 'N/A'} / ${service?.feeRule?.capacityLitres ?? 'N/A'} L (${service?.feeRule?.freeQuotaRule || 'Verify with board'})`,
    '',
    'LINKED INTERRUPTION / ALLOCATION NOTICE',
    notice
      ? `- Notice ID: ${notice.id} (Rev ${notice.revision}, Year ${notice.noticeYear})\n- Effective: ${notice.effectiveFrom} to ${notice.effectiveTo}\n- Wording: ${notice.message}\n- Notice Source: ${notice.source?.sourceUrl || 'Unavailable'} (Verified: ${notice.source?.verifiedAt || 'Unknown'})`
      : '- No active interruption notice selected. Missing notice does not mean supply is normal.',
    '',
    'PRIVATE PROGRESS & MASKED REQUEST DETAILS (ZERO-PII)',
    `- Journey Stage: ${progress?.stage || 'check_notice'}`,
    `- User-Entered Delivery Status: ${progress?.progressStatus || 'not_started'}`,
    `- Masked Locality / Ward: ${maskedPlace}`,
    `- Booking Reference (if entered): ${progress?.bookingRef ? redactPersonalData(progress.bookingRef) : 'Not recorded'}`,
    '',
    'SOURCE-LINKED PROCEDURE & DOCUMENT CHECKLIST',
    ...(docLines.length ? docLines : ['  None recorded']),
    '',
    'OFFICIAL PROVENANCE & BOUNDARIES',
    `- Primary Source: ${service?.source?.sourceTitle || 'Official Charter'} (${service?.source?.sourceUrl || 'Unavailable'})`,
    `- Source Verified Timestamp: ${service?.source?.verifiedAt || 'Unknown'}`,
    `- Tariff Order URL: ${service?.feeRule?.source?.sourceUrl || 'Unavailable'} (Verified: ${service?.feeRule?.source?.verifiedAt || 'Unknown'})`,
    '- Private scratch notes are excluded from this shareable summary.',
    '- Civic Help Setu does not guarantee eligibility, tariff exemption, water potability, or tanker dispatch.',
  ].join('\n');
}

/**
 * Appends an immutable entry to an auditable correction history list.
 */
export function appendCorrectionHistory(
  history = [],
  { actor, action, targetId, previousSummary, newSummary, reason, sourceUrl, timestamp }
) {
  if (!text(actor) || !text(action) || !text(reason) || text(reason).length < 5) {
    return { ok: false, error: 'Actor, action, and a reason of at least 5 characters are required.' };
  }
  const entry = {
    revision: (Array.isArray(history) ? history.length : 0) + 1,
    timestamp: timestamp || new Date().toISOString(),
    actor: text(actor),
    action: text(action),
    targetId: text(targetId) || 'record',
    previousSummary: text(previousSummary) || 'Initial baseline',
    newSummary: text(newSummary) || 'Updated after source check',
    reason: text(reason),
    sourceUrl: text(sourceUrl) || null,
  };
  return {
    ok: true,
    entry,
    history: [...(Array.isArray(history) ? history : []), entry],
  };
}

/**
 * Collects a chronological, auditable correction ledger across all services and notices.
 */
export function buildAuditableCorrectionLedger({ services = [], notices = [] } = {}) {
  const entries = [];
  for (const svc of services) {
    for (const item of svc.correctionHistory || []) {
      entries.push({
        ...item,
        recordType: 'service_rule',
        recordId: svc.id,
        jurisdictionLabel: getApplicabilityLabel(svc),
        year: svc.tariffYear,
      });
    }
  }
  for (const notice of notices) {
    for (const item of notice.correctionHistory || []) {
      entries.push({
        ...item,
        recordType: 'interruption_notice',
        recordId: notice.id,
        jurisdictionLabel: getApplicabilityLabel(notice),
        year: notice.noticeYear,
      });
    }
  }
  return entries.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

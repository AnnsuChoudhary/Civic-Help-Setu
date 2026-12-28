/**
 * Municipal Animal Birth Control Programme Coverage & Sterilization Transparency Map Service
 *
 * Pure domain logic providing:
 * - Strict PII & sensitive-location detection/redaction (passwords, OTPs, Aadhaar, PAN,
 *   IFSC, bank accounts, emails, phones, JWT tokens, and decimal GPS coordinates)
 * - URL safety validation (http/https only)
 * - Source freshness / expiry evaluation
 * - Record schema validation & duplicate detection
 * - Jurisdiction boundary filtering & grouping (never merging distinct authority tiers)
 * - Aggregate coverage transparency summary (separating planned vs reported vs unavailable)
 * - Role-gated review/audit governance engine (`accessControl.js`) with hash-chained audit trail
 * - Printable plain-language summary builder
 */

import {
  DEFAULT_STALE_DAYS,
  INITIAL_ABC_RECORDS,
  JURISDICTION_LEVELS,
  RECORD_CATEGORIES,
  VERIFICATION_STATUSES,
  CONTENT_TYPES,
  GUIDED_WORKFLOW_STEPS,
  EVIDENCE_CHECKLIST_ITEMS,
  SCHEMA_VERSION,
} from '../data/abcCoverageMapData.js';
import { requirePermission } from './accessControl.js';

export const DISCLAIMER_TEXT =
  'Civic Help Setu is an independent civic-information platform. This transparency map summarizes published legal rules, official portal pointers, and clearly labelled illustrative templates. It does not impersonate a government authority, verify live ward sterilization counts, guarantee outcomes, or expose exact animal/feeder locations.';

export const USER_NOTE_LABEL = 'USER-ENTERED NOTE — NOT OFFICIAL STATUS';

const ALLOWED_JURISDICTION_IDS = new Set(JURISDICTION_LEVELS.map((j) => j.id));
const ALLOWED_CATEGORY_IDS = new Set(RECORD_CATEGORIES.map((c) => c.id));
const ALLOWED_STATUS_IDS = new Set(VERIFICATION_STATUSES);
const ALLOWED_CONTENT_TYPES = new Set(Object.values(CONTENT_TYPES));

const PII_PATTERNS = [
  { id: 'JWT_TOKEN', label: 'auth token', regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}/g },
  { id: 'PASSWORD_FIELD', label: 'password/secret', regex: /\b(?:password|passwd|pwd|pin|mpin)\s*[:=]\s*\S+/gi },
  { id: 'OTP_CODE', label: 'OTP code', regex: /\botp\s*[:=\-#]?\s*\d{4,8}\b/gi },
  { id: 'AADHAAR_NUMBER', label: '12-digit ID/Aadhaar-like number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { id: 'PAN_NUMBER', label: 'PAN-like identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { id: 'IFSC_CODE', label: 'IFSC code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g },
  { id: 'BANK_ACCOUNT', label: 'bank account number', regex: /\b(?:a\/c|account(?:\s*no\.?|\s*number)?|bank)\s*[:=#]?\s*\d{9,18}\b/gi },
  { id: 'EMAIL_ADDRESS', label: 'email address', regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { id: 'PHONE_NUMBER', label: 'phone number', regex: /(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g },
  { id: 'GPS_COORDINATE', label: 'exact GPS coordinate (feeder/animal safety)', regex: /\b-?\d{1,2}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,}\b/g },
];

export function detectSensitiveData(input) {
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  const matched = [];
  for (const rule of PII_PATTERNS) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(text)) {
      matched.push({ id: rule.id, label: rule.label });
    }
    rule.regex.lastIndex = 0;
  }
  return {
    hasSensitiveData: matched.length > 0,
    matches: matched,
  };
}

export function redactSensitiveText(input, maxLength = 800) {
  if (input === null || input === undefined) return '';
  let text = String(input);
  for (const rule of PII_PATTERNS) {
    rule.regex.lastIndex = 0;
    text = text.replace(rule.regex, `[REDACTED_${rule.id}]`);
    rule.regex.lastIndex = 0;
  }
  return text.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function isSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidIsoDateOrNotStated(value) {
  if (value === undefined || value === null || value === '' || value === 'Not stated') return true;
  if (!/^\d{4}-\d{2}-\d{2}/.test(String(value))) return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime());
}

export function daysSince(isoDate, referenceDate = new Date()) {
  if (!isoDate || isoDate === 'Not stated') return null;
  const then = new Date(isoDate);
  if (Number.isNaN(then.getTime())) return null;
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) return null;
  const diffMs = ref.getTime() - then.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function evaluateRecordFreshness(record, referenceDate = new Date()) {
  const threshold = Number.isFinite(record?.freshnessDaysThreshold) && record.freshnessDaysThreshold > 0
    ? record.freshnessDaysThreshold
    : DEFAULT_STALE_DAYS;
  const ageDays = daysSince(record?.lastVerifiedAt, referenceDate);

  if (ageDays === null) {
    return { state: 'unknown', ageDays: null, thresholdDays: threshold, isStale: true };
  }
  if (ageDays > threshold) {
    return { state: 'stale', ageDays, thresholdDays: threshold, isStale: true };
  }
  if (ageDays >= Math.floor(threshold * 0.75)) {
    return { state: 'expiring_soon', ageDays, thresholdDays: threshold, isStale: false };
  }
  return { state: 'fresh', ageDays, thresholdDays: threshold, isStale: false };
}

export function computeEffectiveStatus(record, referenceDate = new Date()) {
  const baseStatus = ALLOWED_STATUS_IDS.has(record?.verificationStatus)
    ? record.verificationStatus
    : 'unverified';
  if (['superseded', 'conflicting', 'unavailable', 'incomplete'].includes(baseStatus)) {
    return baseStatus;
  }
  const freshness = evaluateRecordFreshness(record, referenceDate);
  if (freshness.isStale && baseStatus === 'verified') {
    return 'stale';
  }
  return baseStatus;
}

export function getStatusMeta(status) {
  switch (status) {
    case 'verified':
      return { id: 'verified', label: 'Verified source', tone: 'verified' };
    case 'stale':
      return { id: 'stale', label: 'Stale — re-verify', tone: 'stale' };
    case 'conflicting':
      return { id: 'conflicting', label: 'Conflicting info', tone: 'conflicting' };
    case 'incomplete':
      return { id: 'incomplete', label: 'Incomplete disclosure', tone: 'incomplete' };
    case 'unavailable':
      return { id: 'unavailable', label: 'Source unavailable', tone: 'unavailable' };
    case 'superseded':
      return { id: 'superseded', label: 'Superseded', tone: 'superseded' };
    default:
      return { id: 'unverified', label: 'Unverified', tone: 'unverified' };
  }
}

export function getCoverageBandMeta(bandId, bands = []) {
  return bands.find((b) => b.id === bandId) || null;
}

export function normalizeForComparison(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSet(value) {
  const normalized = normalizeForComparison(value);
  return new Set(normalized.split(' ').filter((tok) => tok.length > 2));
}

function jaccardSimilarity(aText, bText) {
  const a = tokenSet(aText);
  const b = tokenSet(bText);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const tok of a) {
    if (b.has(tok)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function detectDuplicates(candidate, existingRecords = []) {
  const matches = [];
  const cTitle = normalizeForComparison(candidate?.title);
  const cAuth = normalizeForComparison(candidate?.issuingAuthority);
  const cJur = normalizeForComparison(candidate?.jurisdictionName);
  const cUrl = String(candidate?.sourceUrl || '').trim().toLowerCase().replace(/\/+$/, '');

  for (const rec of existingRecords) {
    if (!rec || rec.id === candidate?.id) continue;
    const rTitle = normalizeForComparison(rec.title);
    const rAuth = normalizeForComparison(rec.issuingAuthority);
    const rJur = normalizeForComparison(rec.jurisdictionName);
    const rUrl = String(rec.sourceUrl || '').trim().toLowerCase().replace(/\/+$/, '');

    const exactComposite = Boolean(cTitle && cTitle === rTitle && cAuth === rAuth && cJur === rJur);
    const sameUrlSameJurisdiction = Boolean(cUrl && cUrl === rUrl && cJur && cJur === rJur);
    const titleSimilarity = jaccardSimilarity(candidate?.title, rec.title);

    if (exactComposite) {
      matches.push({ recordId: rec.id, title: rec.title, reason: 'EXACT_MATCH', score: 1 });
    } else if (sameUrlSameJurisdiction && titleSimilarity >= 0.45) {
      matches.push({ recordId: rec.id, title: rec.title, reason: 'SAME_URL_AND_JURISDICTION', score: Number(titleSimilarity.toFixed(2)) });
    } else if (cJur && cJur === rJur && titleSimilarity >= 0.72) {
      matches.push({ recordId: rec.id, title: rec.title, reason: 'HIGH_TITLE_SIMILARITY', score: Number(titleSimilarity.toFixed(2)) });
    }
  }
  return matches;
}

export function validateAbcRecord(record, existingRecords = []) {
  const errors = [];
  const warnings = [];

  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record payload must be an object.'], warnings, duplicates: [] };
  }

  if (!String(record.title || '').trim() || String(record.title).trim().length < 6) {
    errors.push('Title must be at least 6 characters.');
  }
  if (!String(record.issuingAuthority || '').trim()) {
    errors.push('Issuing authority is required.');
  }
  if (!ALLOWED_JURISDICTION_IDS.has(record.jurisdictionLevel)) {
    errors.push('Jurisdiction level must be one of national, state, district, municipal, or agency.');
  }
  if (!String(record.jurisdictionName || '').trim()) {
    errors.push('Jurisdiction name is required.');
  }
  if (!ALLOWED_CATEGORY_IDS.has(record.category)) {
    errors.push('Category must be a recognized ABC transparency category.');
  }
  if (!isSafeHttpUrl(record.sourceUrl)) {
    errors.push('Source URL must be a valid http:// or https:// URL.');
  }
  if (!ALLOWED_STATUS_IDS.has(record.verificationStatus)) {
    errors.push('Verification status must be a valid status value.');
  }
  if (record.contentType && !ALLOWED_CONTENT_TYPES.has(record.contentType)) {
    errors.push('Content type must be official_source or general_guidance.');
  }
  if (!isValidIsoDateOrNotStated(record.publicationDate)) {
    errors.push('Publication date must be YYYY-MM-DD or "Not stated".');
  }
  if (!isValidIsoDateOrNotStated(record.effectiveDate)) {
    errors.push('Effective date must be YYYY-MM-DD or "Not stated".');
  }
  if (!isValidIsoDateOrNotStated(record.lastVerifiedAt)) {
    errors.push('Last-verified date must be YYYY-MM-DD or "Not stated".');
  }

  const piiCheck = detectSensitiveData({
    title: record.title,
    issuingAuthority: record.issuingAuthority,
    jurisdictionName: record.jurisdictionName,
    summary: record.summary,
    plainLanguageNextStep: record.plainLanguageNextStep,
    reviewerNotes: record.reviewerNotes,
    contractorDisclosure: record.contractorDisclosure,
  });
  if (piiCheck.hasSensitiveData) {
    errors.push(
      `Remove sensitive personal or location data before saving: ${piiCheck.matches.map((m) => m.label).join(', ')}.`
    );
  }

  if (record.publicationDate === 'Not stated' || !record.publicationDate) {
    warnings.push('Publication date is missing — record should be reviewed for completeness.');
  }
  if (record.lastVerifiedAt === 'Not stated' || !record.lastVerifiedAt) {
    warnings.push('Last-verified date is missing — record will display as stale/unknown.');
  }

  const duplicates = detectDuplicates(record, existingRecords);
  if (duplicates.length > 0) {
    warnings.push(`Potential duplicate detected against ${duplicates.length} existing record(s).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    duplicates,
  };
}

export function filterAbcRecords(records = [], filters = {}, referenceDate = new Date()) {
  const {
    jurisdictionLevel = 'all',
    category = 'all',
    status = 'all',
    zoneId = 'all',
    contentType = 'all',
    query = '',
  } = filters;
  const q = normalizeForComparison(query);

  return records.filter((rec) => {
    if (!rec) return false;
    if (jurisdictionLevel !== 'all' && rec.jurisdictionLevel !== jurisdictionLevel) return false;
    if (category !== 'all' && rec.category !== category) return false;
    if (zoneId !== 'all' && rec.zoneId !== zoneId) return false;
    if (contentType !== 'all' && rec.contentType !== contentType) return false;
    const effectiveStatus = computeEffectiveStatus(rec, referenceDate);
    if (status !== 'all' && effectiveStatus !== status) return false;
    if (q) {
      const haystack = normalizeForComparison(
        [
          rec.title,
          rec.issuingAuthority,
          rec.jurisdictionName,
          rec.municipality,
          rec.district,
          rec.state,
          rec.summary,
          rec.plainLanguageNextStep,
          rec.contractorDisclosure?.entityName,
        ].join(' ')
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function groupRecordsByJurisdiction(records = [], referenceDate = new Date()) {
  const groups = JURISDICTION_LEVELS.map((tier) => ({
    ...tier,
    records: [],
  }));
  const groupMap = new Map(groups.map((g) => [g.id, g]));

  for (const rec of records) {
    const target = groupMap.get(rec?.jurisdictionLevel);
    if (target) {
      target.records.push({
        ...rec,
        effectiveStatus: computeEffectiveStatus(rec, referenceDate),
        freshness: evaluateRecordFreshness(rec, referenceDate),
      });
    }
  }
  return groups;
}

export function summarizeAbcCoverage(records = [], referenceDate = new Date()) {
  const counts = {
    total: records.length,
    verified: 0,
    stale: 0,
    conflicting: 0,
    incomplete: 0,
    unavailable: 0,
    superseded: 0,
    unverified: 0,
    officialSources: 0,
    generalGuidance: 0,
    contractorRecords: 0,
    coverageRecords: 0,
    complaintChannels: 0,
  };

  for (const rec of records) {
    const st = computeEffectiveStatus(rec, referenceDate);
    counts[st] = (counts[st] || 0) + 1;
    if (rec.contentType === CONTENT_TYPES.OFFICIAL_SOURCE) counts.officialSources += 1;
    else counts.generalGuidance += 1;
    if (rec.category === 'contractor' || rec.contractorDisclosure) counts.contractorRecords += 1;
    if (rec.category === 'coverage' || rec.coverageMetrics) counts.coverageRecords += 1;
    if (rec.category === 'complaint_channel' || rec.complaintChannel) counts.complaintChannels += 1;
  }

  return counts;
}

export function computeChecklistProgress(checkedIds = [], items = EVIDENCE_CHECKLIST_ITEMS) {
  const checkedSet = new Set(Array.isArray(checkedIds) ? checkedIds : []);
  const required = items.filter((item) => item.tier === 'required');
  const optional = items.filter((item) => item.tier === 'optional');
  const requiredDone = required.filter((item) => checkedSet.has(item.id)).length;
  const optionalDone = optional.filter((item) => checkedSet.has(item.id)).length;
  const totalDone = requiredDone + optionalDone;
  const requiredPct = required.length === 0 ? 100 : Math.round((requiredDone / required.length) * 100);
  const overallPct = items.length === 0 ? 100 : Math.round((totalDone / items.length) * 100);

  return {
    requiredDone,
    requiredTotal: required.length,
    requiredPct,
    optionalDone,
    optionalTotal: optional.length,
    totalDone,
    totalItems: items.length,
    overallPct,
  };
}

/**
 * Deterministic lightweight hash used solely for chaining browser-local audit log records.
 * Production deployments must enforce server-side immutable storage & cryptographic signing.
 */
function computeChainHash(prevHash, payload) {
  const str = `${prevHash}|${JSON.stringify(payload)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `abc-${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function verifyAuditChain(entries = []) {
  let prev = 'GENESIS';
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.prevHash !== prev) {
      return { valid: false, brokenIndex: i, reason: 'PREV_HASH_MISMATCH' };
    }
    const { hash, ...body } = entry;
    const expected = computeChainHash(prev, body);
    if (hash !== expected) {
      return { valid: false, brokenIndex: i, reason: 'ENTRY_HASH_MISMATCH' };
    }
    prev = hash;
  }
  return { valid: true, brokenIndex: -1, count: entries.length };
}

export function createAbcCoverageGovernanceEngine({
  initialRecords = INITIAL_ABC_RECORDS,
  enforceClientPermission = true,
  clock = () => new Date().toISOString().slice(0, 10),
} = {}) {
  const clone = (v) => JSON.parse(JSON.stringify(v));
  let records = clone(initialRecords);
  const auditLog = [];

  function appendAudit(event) {
    const prevHash = auditLog.length > 0 ? auditLog[auditLog.length - 1].hash : 'GENESIS';
    const body = {
      seq: auditLog.length + 1,
      timestamp: clock(),
      action: event.action,
      recordId: event.recordId,
      previousStatus: event.previousStatus || null,
      nextStatus: event.nextStatus || null,
      reason: redactSensitiveText(event.reason || '', 240),
      actorRole: event.actorRole || 'admin',
      prevHash,
    };
    const hash = computeChainHash(prevHash, body);
    const entry = { ...body, hash };
    auditLog.push(entry);
    return entry;
  }

  function ensureReviewPermission() {
    if (enforceClientPermission) {
      requirePermission('abcCoverageMap.review');
    }
  }

  function ensureAuditPermission() {
    if (enforceClientPermission) {
      requirePermission('abcCoverageMap.audit');
    }
  }

  return {
    listRecords() {
      return clone(records);
    },

    addRecord(candidate, reason = 'New public record added') {
      ensureReviewPermission();
      const validation = validateAbcRecord(candidate, records);
      if (!validation.valid) {
        return { ok: false, errors: validation.errors, warnings: validation.warnings, duplicates: validation.duplicates };
      }
      if (validation.duplicates.some((d) => d.reason === 'EXACT_MATCH')) {
        return {
          ok: false,
          errors: ['Duplicate record rejected: an exact title, authority, and jurisdiction match already exists.'],
          warnings: validation.warnings,
          duplicates: validation.duplicates,
        };
      }
      const newRecord = {
        ...clone(candidate),
        id: candidate.id || `abc-rec-${records.length + 1}`,
        sourceVersion: candidate.sourceVersion || 'v1.0',
        amendmentHistory: Array.isArray(candidate.amendmentHistory) ? clone(candidate.amendmentHistory) : [],
        reviewFlags: Array.isArray(candidate.reviewFlags) ? clone(candidate.reviewFlags) : [],
        reviewerNotes: redactSensitiveText(candidate.reviewerNotes || '', 300),
      };
      records.push(newRecord);
      const audit = appendAudit({
        action: 'RECORD_ADDED',
        recordId: newRecord.id,
        nextStatus: newRecord.verificationStatus,
        reason,
      });
      return { ok: true, record: clone(newRecord), warnings: validation.warnings, audit };
    },

    reviewRecord({ recordId, nextStatus, reason, reviewerNotes, amendVersion } = {}) {
      ensureReviewPermission();
      const index = records.findIndex((r) => r.id === recordId);
      if (index === -1) {
        return { ok: false, errors: [`Record not found: ${recordId}`] };
      }
      if (!ALLOWED_STATUS_IDS.has(nextStatus)) {
        return { ok: false, errors: ['Invalid target verification status.'] };
      }
      if (!String(reason || '').trim() || String(reason).trim().length < 5) {
        return { ok: false, errors: ['Reviewer reason (at least 5 characters) is required.'] };
      }
      const pii = detectSensitiveData({ reason, reviewerNotes });
      if (pii.hasSensitiveData) {
        return { ok: false, errors: ['Sensitive personal or location data is not allowed in review notes.'] };
      }

      const current = records[index];
      const previousStatus = current.verificationStatus;
      const updated = clone(current);
      updated.verificationStatus = nextStatus;
      if (reviewerNotes !== undefined) {
        updated.reviewerNotes = redactSensitiveText(reviewerNotes, 300);
      }

      if (['stale', 'conflicting', 'incomplete', 'unavailable', 'superseded'].includes(nextStatus)) {
        const flags = new Set(updated.reviewFlags || []);
        flags.add(nextStatus);
        updated.reviewFlags = [...flags];
      } else if (nextStatus === 'verified') {
        updated.reviewFlags = [];
        updated.lastVerifiedAt = clock();
      }

      const nextVersion = amendVersion || updated.sourceVersion;
      updated.amendmentHistory = [
        ...(updated.amendmentHistory || []),
        {
          version: nextVersion,
          date: clock(),
          note: `${previousStatus} → ${nextStatus}: ${redactSensitiveText(reason, 200)}`,
        },
      ];
      updated.sourceVersion = nextVersion;

      records[index] = updated;
      const audit = appendAudit({
        action: 'RECORD_REVIEWED',
        recordId,
        previousStatus,
        nextStatus,
        reason,
      });
      return { ok: true, record: clone(updated), audit };
    },

    getAuditLog() {
      ensureAuditPermission();
      return clone(auditLog);
    },

    verifyChain() {
      ensureAuditPermission();
      return verifyAuditChain(auditLog);
    },
  };
}

export function buildPrintableSummary({
  draft = {},
  records = INITIAL_ABC_RECORDS,
  referenceDate = new Date(),
} = {}) {
  const checkedIds = Array.isArray(draft.checkedIds) ? draft.checkedIds : [];
  const progress = computeChecklistProgress(checkedIds);
  const selectedJurisdiction = draft.selectedJurisdiction || 'all';
  const filtered = filterAbcRecords(records, { jurisdictionLevel: selectedJurisdiction }, referenceDate);
  const notes = Array.isArray(draft.userNotes) ? draft.userNotes : [];

  const lines = [
    'MUNICIPAL ABC PROGRAMME COVERAGE & STERILIZATION TRANSPARENCY SUMMARY',
    '='.repeat(68),
    `Schema Version: ${SCHEMA_VERSION}`,
    `Prepared Date: ${new Date(referenceDate).toISOString().slice(0, 10)}`,
    `Jurisdiction Filter: ${selectedJurisdiction}`,
    '',
    'INDEPENDENT PLATFORM NOTICE',
    DISCLAIMER_TEXT,
    '',
    'GUIDED WORKFLOW & EVIDENCE PROGRESS',
    `Required checks: ${progress.requiredDone}/${progress.requiredTotal} (${progress.requiredPct}%)`,
    `Optional checks: ${progress.optionalDone}/${progress.optionalTotal}`,
    ...GUIDED_WORKFLOW_STEPS.map((s) => `${s.step}. ${s.title}`),
    '',
    'REFERENCED SOURCES & TRANSPARENCY RECORDS',
    ...filtered.map((rec) => {
      const st = getStatusMeta(computeEffectiveStatus(rec, referenceDate)).label;
      return `- [${rec.jurisdictionLevel.toUpperCase()} | ${st}] ${rec.title} — ${rec.issuingAuthority} (${rec.sourceUrl}) | Verified: ${rec.lastVerifiedAt || 'Not stated'}`;
    }),
    '',
    'USER-ENTERED NOTES (NON-OFFICIAL)',
    ...(notes.length > 0
      ? notes.map((n) => `- [${USER_NOTE_LABEL}] (${n.createdAt || 'date not stated'}) ${redactSensitiveText(n.text, 400)}`)
      : ['- None entered']),
    '',
    'This printable sheet is for personal preparation only and is not an official government order, contract verification, or complaint receipt.',
  ];

  return lines.join('\n');
}

/**
 * @file communityPondEncroachmentService.js
 * @description Pure domain engine for Community Pond Encroachment Complaint
 * Evidence and Restoration Follow-Up (#6088).
 *
 * Works identically in browser (Vite) and plain Node ESM.
 * Reuses existing safeContent, dataMinimization, and accessControl helpers.
 */

import {
  AUTHORITY_CHECKLISTS,
  DEFAULT_POND_REFERENCE_DATE,
  FRESHNESS_THRESHOLDS_DAYS,
  INITIAL_PUBLIC_RECORDS,
  INITIAL_SYNTHETIC_OBSERVATIONS,
  JURISDICTION_TIERS,
  JURISDICTION_TIER_MAP,
  OBSERVATION_CATEGORIES,
  ORIGIN_LABELS,
  ORIGIN_TYPES,
  POND_GLOSSARY,
  POND_SCHEMA_VERSION,
  POND_SYNTHETIC_WATERMARK,
  RECORD_TYPES,
  RELATED_WORKSPACES,
  SUPPORTED_POND_SCHEMA_VERSIONS,
  VERIFICATION_STATUS_META,
  WORKFLOW_STEPS,
} from '../data/communityPondEncroachmentData.js';
import { actorLabel, requirePermission } from './accessControl.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export {
  AUTHORITY_CHECKLISTS,
  DEFAULT_POND_REFERENCE_DATE,
  FRESHNESS_THRESHOLDS_DAYS,
  INITIAL_PUBLIC_RECORDS,
  INITIAL_SYNTHETIC_OBSERVATIONS,
  JURISDICTION_TIERS,
  JURISDICTION_TIER_MAP,
  OBSERVATION_CATEGORIES,
  ORIGIN_LABELS,
  ORIGIN_TYPES,
  POND_GLOSSARY,
  POND_SCHEMA_VERSION,
  POND_SYNTHETIC_WATERMARK,
  RECORD_TYPES,
  RELATED_WORKSPACES,
  SUPPORTED_POND_SCHEMA_VERSIONS,
  VERIFICATION_STATUS_META,
  WORKFLOW_STEPS,
};

const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SHORTENER_HOST_RE = /^(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd|ow\.ly)$/i;
const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const DECIMAL_COORD_RE = /(?<!\d)-?(?:[0-8]?\d(?:\.\d{3,})|90(?:\.0{3,})?)\s*,\s*-?(?:1[0-7]\d|[0-9]?\d)(?:\.\d{3,})/;
const DMS_COORD_RE = /\b\d{1,3}\s*°\s*\d{1,2}\s*['′]\s*\d{1,2}(?:\.\d+)?\s*["″]?\s*[NS]\b/i;

const SENSITIVE_KEY_RE =
  /^(?:aadhaar|pan|otp|password|passcode|pin|token|secret|phone|mobile|email|ifsc|bankaccount|accountnumber|cvv|bytes|buffer|filedata|rawbytes)$/i;
const RAW_COORDINATE_KEYS = new Set([
  'latitude',
  'longitude',
  'lat',
  'lng',
  'exactCoordinates',
  'gpsPin',
  'exactLocation',
]);
const PROHIBITED_PII_VALUE_RES = [
  { type: 'aadhaar', re: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { type: 'pan', re: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { type: 'email', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/ },
  { type: 'phone', re: /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/ },
  { type: 'voter_id', re: /\b[A-Z]{3}\d{7}\b/ },
  { type: 'ifsc', re: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { type: 'jwt', re: /\beyJ[A-Za-z0-9_-]{6,}(?:\.[A-Za-z0-9_-]+){0,2}/ },
  { type: 'otp_literal', re: /\botp\s*[:=-]?\s*\d{4,8}\b/i },
  { type: 'data_url', re: /^data:[a-z0-9/+.-]+;base64,/i },
];
const PROHIBITED_CLAIM_RE =
  /\b(?:guaranteed\s+(?:removal|eviction|restoration|approval|outcome)|legally\s+(?:guilty|proven\s+encroacher)|confirmed\s+illegal\s+encroachment\s+by|safe\s+to\s+drink|100%\s+potable|zero\s+health\s+risk)\b/i;

const VALID_REVIEW_ACTIONS = new Set([
  'approve',
  'needs_correction',
  'mark_stale',
  'mark_conflicting',
  'mark_superseded',
  'mark_unavailable',
  'reject',
]);

function parseIsoDayUtc(value) {
  if (typeof value !== 'string') return null;
  const match = ISO_DAY_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return ms;
}

function diffDaysUtc(fromDay, toDay) {
  const fromMs = parseIsoDayUtc(fromDay);
  const toMs = parseIsoDayUtc(toDay);
  if (fromMs === null || toMs === null) return null;
  return Math.floor((toMs - fromMs) / 86400000);
}

/**
 * Redacts personal data, tokens, and exact coordinates from free text.
 */
export function redactPondText(text = '') {
  const minimized = minimizeForExternal(String(text ?? ''));
  return minimized
    .replace(DECIMAL_COORD_RE, '[REDACTED_COORDS]')
    .replace(DMS_COORD_RE, '[REDACTED_COORDS]')
    .replace(/\botp\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]')
    .replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/g, '[REDACTED_IFSC]');
}

/**
 * Recursively detects prohibited PII keys or values (Aadhaar, PAN, OTP,
 * password, tokens, phone, email, bank/IFSC, raw file bytes/data URLs).
 */
export function detectForbiddenPondPII(value, path = 'root') {
  const findings = [];
  function walk(node, currentPath, depth) {
    if (node === null || node === undefined || depth > 8) return;
    if (typeof node === 'string') {
      for (const rule of PROHIBITED_PII_VALUE_RES) {
        if (rule.re.test(node)) {
          findings.push({ path: currentPath, type: rule.type });
        }
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${currentPath}[${idx}]`, depth + 1));
      return;
    }
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        const cleanKey = k.replace(/[_-]/g, '').toLowerCase();
        if (SENSITIVE_KEY_RE.test(cleanKey)) {
          findings.push({ path: `${currentPath}.${k}`, type: 'sensitive_key' });
        }
        walk(v, `${currentPath}.${k}`, depth + 1);
      }
    }
  }
  walk(value, path, 0);
  return { clean: findings.length === 0, findings };
}

export function hasForbiddenPondPII(value) {
  return !detectForbiddenPondPII(value).clean;
}

/**
 * Flags exact GPS coordinates so sensitive pond locations/persons are not exposed.
 */
export function detectSensitiveLocationExposure(value, path = 'root') {
  const findings = [];
  function walk(node, currentPath, depth) {
    if (node === null || node === undefined || depth > 8) return;
    if (typeof node === 'string') {
      if (DECIMAL_COORD_RE.test(node) || DMS_COORD_RE.test(node)) {
        findings.push({ path: currentPath, reason: 'exact_coordinates' });
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${currentPath}[${idx}]`, depth + 1));
      return;
    }
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        if (RAW_COORDINATE_KEYS.has(k) && v !== '' && v !== null && v !== undefined) {
          findings.push({ path: `${currentPath}.${k}`, reason: 'coordinate_key' });
        }
        walk(v, `${currentPath}.${k}`, depth + 1);
      }
    }
  }
  walk(value, path, 0);
  return { exposed: findings.length > 0, findings };
}

/**
 * Validates that an external source URL is safe HTTP(S), not a shortener or IP literal.
 */
export function validateOfficialSourceUrl(url) {
  if (typeof url !== 'string' || !url.trim()) {
    return { valid: false, url: '', reason: 'Source URL is required.' };
  }
  const safe = safeHttpUrl(url.trim());
  if (!safe) {
    return { valid: false, url: '', reason: 'Source URL must use http:// or https:// only.' };
  }
  try {
    const parsed = new URL(safe);
    if (SHORTENER_HOST_RE.test(parsed.hostname)) {
      return { valid: false, url: '', reason: 'Shortened URLs are not permitted for official sources.' };
    }
    if (IPV4_RE.test(parsed.hostname) || parsed.hostname === 'localhost') {
      return { valid: false, url: '', reason: 'Direct IP addresses or localhost URLs are not permitted.' };
    }
    return { valid: true, url: parsed.toString(), reason: '' };
  } catch {
    return { valid: false, url: '', reason: 'Source URL format is invalid.' };
  }
}

/**
 * Computes effective freshness & display status for a public record without hiding caveats.
 */
export function evaluateRecordFreshness(record = {}, referenceDate = DEFAULT_POND_REFERENCE_DATE) {
  const baseStatus = String(record.verificationStatus || 'unverified').toLowerCase();
  const missingFields = [];

  if (!record.issuingAuthority || !String(record.issuingAuthority).trim()) missingFields.push('issuingAuthority');
  if (!record.jurisdictionTier || !JURISDICTION_TIER_MAP[record.jurisdictionTier]) missingFields.push('jurisdictionTier');
  if (!record.sourceUrl || !validateOfficialSourceUrl(record.sourceUrl).valid) missingFields.push('sourceUrl');
  if (!parseIsoDayUtc(record.publicationDate) && !parseIsoDayUtc(record.effectiveDate)) missingFields.push('effectiveDate');

  const daysSinceVerification = parseIsoDayUtc(record.lastVerifiedAt)
    ? diffDaysUtc(record.lastVerifiedAt, referenceDate)
    : null;

  if (baseStatus === 'superseded') {
    return {
      status: 'superseded',
      meta: VERIFICATION_STATUS_META.superseded,
      daysSinceVerification,
      needsReview: false,
      missingFields,
      reason: 'Replaced by a newer record; preserved for amendment history.',
    };
  }
  if (baseStatus === 'unavailable') {
    return {
      status: 'unavailable',
      meta: VERIFICATION_STATUS_META.unavailable,
      daysSinceVerification,
      needsReview: true,
      missingFields,
      reason: 'Official source could not be retrieved during the latest check.',
    };
  }
  if (baseStatus === 'conflicting') {
    return {
      status: 'conflicting',
      meta: VERIFICATION_STATUS_META.conflicting,
      daysSinceVerification,
      needsReview: true,
      missingFields,
      reason: 'Conflicting details detected across referenced sources.',
    };
  }
  if (missingFields.length > 0 || baseStatus === 'incomplete') {
    return {
      status: 'incomplete',
      meta: VERIFICATION_STATUS_META.incomplete,
      daysSinceVerification,
      needsReview: true,
      missingFields,
      reason:
        missingFields.length > 0
          ? `Missing required provenance fields: ${missingFields.join(', ')}.`
          : 'Marked incomplete and queued for review.',
    };
  }
  if (record.effectiveEndDate && parseIsoDayUtc(record.effectiveEndDate)) {
    const pastEnd = diffDaysUtc(record.effectiveEndDate, referenceDate);
    if (pastEnd !== null && pastEnd > 0) {
      return {
        status: 'expired',
        meta: VERIFICATION_STATUS_META.expired,
        daysSinceVerification,
        needsReview: true,
        missingFields: [],
        reason: `Effective window ended on ${record.effectiveEndDate} (${pastEnd} day(s) ago).`,
      };
    }
  }
  if (baseStatus === 'stale' || (daysSinceVerification !== null && daysSinceVerification > FRESHNESS_THRESHOLDS_DAYS.staleAfterDays)) {
    return {
      status: 'stale',
      meta: VERIFICATION_STATUS_META.stale,
      daysSinceVerification,
      needsReview: true,
      missingFields: [],
      reason:
        daysSinceVerification !== null
          ? `Last verified ${daysSinceVerification} days ago (exceeds ${FRESHNESS_THRESHOLDS_DAYS.staleAfterDays}-day threshold).`
          : 'Marked stale — re-verify against the official source.',
    };
  }
  if (baseStatus === 'verified' && daysSinceVerification !== null && daysSinceVerification >= 0) {
    return {
      status: 'verified',
      meta: VERIFICATION_STATUS_META.verified,
      daysSinceVerification,
      needsReview: false,
      missingFields: [],
      reason: `Verified ${daysSinceVerification} day(s) ago.`,
    };
  }
  return {
    status: 'unverified',
    meta: VERIFICATION_STATUS_META.unverified,
    daysSinceVerification,
    needsReview: true,
    missingFields: [],
    reason: 'Pending reviewer verification against an official source.',
  };
}

/**
 * Validates a new or edited public record submission.
 */
export function validatePublicRecord(input = {}, referenceDate = DEFAULT_POND_REFERENCE_DATE) {
  const errors = [];
  const warnings = [];

  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Record payload must be an object.'], warnings, sanitized: null };
  }

  const piiCheck = detectForbiddenPondPII(input, 'record');
  if (!piiCheck.clean) {
    errors.push(`Personal or sensitive data is prohibited (${piiCheck.findings.map((f) => f.type).join(', ')}).`);
  }

  const locCheck = detectSensitiveLocationExposure(input, 'record');
  if (locCheck.exposed) {
    errors.push('Exact GPS coordinates are not permitted; use general ward/district names only.');
  }

  const title = sanitizePlainText(input.title || '', { max: 180, multiline: false });
  const issuingAuthority = sanitizePlainText(input.issuingAuthority || '', { max: 160, multiline: false });
  const jurisdictionTier = sanitizePlainText(input.jurisdictionTier || '', { max: 40, multiline: false });
  const jurisdictionLabel = sanitizePlainText(input.jurisdictionLabel || '', { max: 140, multiline: false });
  const recordType = sanitizePlainText(input.recordType || 'notice', { max: 40, multiline: false });
  const referenceCode = sanitizePlainText(input.referenceCode || '', { max: 60, multiline: false });
  const publicationDate = sanitizePlainText(input.publicationDate || '', { max: 20, multiline: false });
  const effectiveDate = sanitizePlainText(input.effectiveDate || '', { max: 20, multiline: false });
  const effectiveEndDate = sanitizePlainText(input.effectiveEndDate || '', { max: 20, multiline: false });
  const lastVerifiedAt = sanitizePlainText(input.lastVerifiedAt || '', { max: 20, multiline: false });
  const summary = sanitizePlainText(input.summary || '', { max: 600, multiline: true });
  const caveat = sanitizePlainText(input.caveat || '', { max: 300, multiline: true });

  if (title.length < 5) errors.push('Title must be at least 5 characters.');
  if (issuingAuthority.length < 3) errors.push('Issuing authority is required.');
  if (!JURISDICTION_TIER_MAP[jurisdictionTier]) {
    errors.push(`Jurisdiction tier must be one of: ${JURISDICTION_TIERS.map((t) => t.id).join(', ')}.`);
  }
  if (!jurisdictionLabel) errors.push('Jurisdiction boundary label is required.');
  if (!RECORD_TYPES.some((t) => t.id === recordType)) {
    errors.push(`Record type must be one of: ${RECORD_TYPES.map((t) => t.id).join(', ')}.`);
  }

  const urlCheck = validateOfficialSourceUrl(input.sourceUrl);
  if (!urlCheck.valid) errors.push(urlCheck.reason);

  if (publicationDate && !parseIsoDayUtc(publicationDate)) {
    errors.push('Publication date must be a valid YYYY-MM-DD date.');
  }
  if (effectiveDate && !parseIsoDayUtc(effectiveDate)) {
    errors.push('Effective date must be a valid YYYY-MM-DD date.');
  }
  if (!publicationDate && !effectiveDate) {
    errors.push('At least a publication date or effective date is required.');
  }
  if (effectiveEndDate && !parseIsoDayUtc(effectiveEndDate)) {
    errors.push('Effective end date must be a valid YYYY-MM-DD date.');
  }
  if (effectiveDate && effectiveEndDate && parseIsoDayUtc(effectiveDate) && parseIsoDayUtc(effectiveEndDate)) {
    if (diffDaysUtc(effectiveDate, effectiveEndDate) < 0) {
      errors.push('Effective end date cannot be earlier than effective date.');
    }
  }
  if (lastVerifiedAt && !parseIsoDayUtc(lastVerifiedAt)) {
    errors.push('Last-verified date must be a valid YYYY-MM-DD date.');
  }
  if (lastVerifiedAt && parseIsoDayUtc(lastVerifiedAt) && diffDaysUtc(lastVerifiedAt, referenceDate) < 0) {
    errors.push('Last-verified date cannot be in the future.');
  }

  const combinedText = `${title} ${summary} ${caveat}`;
  if (PROHIBITED_CLAIM_RE.test(combinedText)) {
    errors.push(
      'Do not state guaranteed outcomes, definitive legal guilt, or unverified drinking-water health claims.'
    );
  }

  if (!lastVerifiedAt) {
    warnings.push('No last-verified date provided; record will be marked unverified pending review.');
  }

  const sanitized = {
    title,
    recordType,
    issuingAuthority,
    jurisdictionTier,
    jurisdictionLabel,
    referenceCode,
    sourceUrl: urlCheck.url,
    publicationDate,
    effectiveDate,
    effectiveEndDate,
    lastVerifiedAt,
    summary,
    caveat,
    origin: ORIGIN_TYPES.OFFICIAL_RECORD,
    verificationStatus: lastVerifiedAt ? 'unverified' : 'incomplete',
    reviewStatus: 'pending_review',
  };

  return { valid: errors.length === 0, errors, warnings, sanitized };
}

function normalizeTokenSet(str) {
  return new Set(
    String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((tok) => tok.length > 2)
  );
}

function jaccardSimilarity(a, b) {
  const setA = normalizeTokenSet(a);
  const setB = normalizeTokenSet(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const tok of setA) {
    if (setB.has(tok)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Detects duplicate or near-duplicate public records by reference code,
 * source URL + jurisdiction, or title/authority similarity.
 */
export function detectDuplicateRecords(existingRecords = [], candidate = {}) {
  const duplicates = [];
  const candRef = String(candidate.referenceCode || '').trim().toLowerCase();
  const candUrl = String(candidate.sourceUrl || '').trim().toLowerCase().replace(/\/$/, '');
  const candTier = String(candidate.jurisdictionTier || '').trim().toLowerCase();
  const candTitle = String(candidate.title || '').trim();
  const candAuthority = String(candidate.issuingAuthority || '').trim();

  for (const rec of existingRecords) {
    if (candidate.recordId && rec.recordId === candidate.recordId) continue;
    const recRef = String(rec.referenceCode || '').trim().toLowerCase();
    const recUrl = String(rec.sourceUrl || '').trim().toLowerCase().replace(/\/$/, '');
    const recTier = String(rec.jurisdictionTier || '').trim().toLowerCase();

    if (candRef && recRef && candRef === recRef) {
      duplicates.push({ recordId: rec.recordId, title: rec.title, reason: 'matching_reference_code', score: 1 });
      continue;
    }

    const titleSim = jaccardSimilarity(candTitle, rec.title);
    const authSim = jaccardSimilarity(candAuthority, rec.issuingAuthority);

    if (candUrl && recUrl && candUrl === recUrl && candTier === recTier && titleSim >= 0.45) {
      duplicates.push({
        recordId: rec.recordId,
        title: rec.title,
        reason: 'matching_source_url_and_topic',
        score: Number(titleSim.toFixed(2)),
      });
      continue;
    }

    if (titleSim >= 0.72 && authSim >= 0.5 && candTier === recTier) {
      duplicates.push({
        recordId: rec.recordId,
        title: rec.title,
        reason: 'high_title_and_authority_similarity',
        score: Number(((titleSim + authSim) / 2).toFixed(2)),
      });
    }
  }

  return { hasDuplicates: duplicates.length > 0, duplicates };
}

/**
 * Strictly separates public records into authority-scoped buckets so rules
 * from different jurisdictions are never mixed unqualified.
 */
export function groupRecordsByJurisdiction(records = [], referenceDate = DEFAULT_POND_REFERENCE_DATE) {
  const grouped = {};
  for (const tier of JURISDICTION_TIERS) {
    grouped[tier.id] = {
      tier,
      records: [],
    };
  }
  for (const record of records) {
    const bucket = grouped[record.jurisdictionTier];
    if (!bucket) continue;
    bucket.records.push({
      ...record,
      freshness: evaluateRecordFreshness(record, referenceDate),
    });
  }
  return grouped;
}

/**
 * Returns ONLY the checklist items scoped to the specified jurisdiction tier.
 */
export function getJurisdictionChecklist(tierId) {
  if (!JURISDICTION_TIER_MAP[tierId]) return [];
  return (AUTHORITY_CHECKLISTS[tierId] || []).map((item) => ({
    ...item,
    jurisdictionTier: tierId,
    jurisdictionLabel: JURISDICTION_TIER_MAP[tierId].label,
  }));
}

/**
 * Validates a user-entered dated observation.
 * User observations are always tagged `origin: 'user_entered_note'` and never
 * treated as official case status.
 */
export function validateObservationInput(input = {}, referenceDate = DEFAULT_POND_REFERENCE_DATE) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Observation input is required.'], sanitized: null };
  }

  const piiCheck = detectForbiddenPondPII(input, 'observation');
  if (!piiCheck.clean) {
    errors.push(
      `Remove personal or sensitive details (${piiCheck.findings.map((f) => f.type).join(', ')}) before saving.`
    );
  }

  const locCheck = detectSensitiveLocationExposure(input, 'observation');
  if (locCheck.exposed) {
    errors.push('Do not include exact GPS coordinates; describe the general ward or landmark only.');
  }

  const observedDate = sanitizePlainText(input.observedDate || '', { max: 20, multiline: false });
  const category = sanitizePlainText(input.category || 'boundary_change', { max: 40, multiline: false });
  const jurisdictionTier = sanitizePlainText(input.jurisdictionTier || 'municipal', { max: 40, multiline: false });
  const generalLocation = sanitizePlainText(input.generalLocation || '', { max: 140, multiline: false });
  const note = sanitizePlainText(input.note || '', { max: 500, multiline: true });
  const evidenceRef = sanitizePlainText(input.evidenceRef || '', { max: 80, multiline: false });

  if (!parseIsoDayUtc(observedDate)) {
    errors.push('Observation date must be a valid YYYY-MM-DD date.');
  } else if (diffDaysUtc(observedDate, referenceDate) < 0) {
    errors.push('Observation date cannot be in the future.');
  }

  if (!OBSERVATION_CATEGORIES.some((c) => c.id === category)) {
    errors.push('Select a valid observation category.');
  }
  if (!JURISDICTION_TIER_MAP[jurisdictionTier]) {
    errors.push('Select a valid authority boundary for this observation.');
  }
  if (note.length < 10) {
    errors.push('Describe your factual observation in at least 10 characters.');
  }
  if (PROHIBITED_CLAIM_RE.test(note)) {
    errors.push(
      'Keep observations factual and neutral — avoid claiming guaranteed outcomes, legal guilt, or unverified health certifications.'
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      observedDate,
      category,
      jurisdictionTier,
      generalLocation: generalLocation || 'General area (not specified)',
      note,
      evidenceRef,
      origin: ORIGIN_TYPES.USER_NOTE,
    },
  };
}

/**
 * Checks whether a user-entered observation duplicates an existing entry.
 */
export function isDuplicateObservation(existing = [], candidate = {}) {
  const candDate = String(candidate.observedDate || '').trim();
  const candCat = String(candidate.category || '').trim();
  const candNote = String(candidate.note || '').trim().toLowerCase();
  return existing.some((item) => {
    if (String(item.observedDate || '').trim() !== candDate) return false;
    if (String(item.category || '').trim() !== candCat) return false;
    const itemNote = String(item.note || '').trim().toLowerCase();
    return itemNote === candNote || jaccardSimilarity(itemNote, candNote) >= 0.8;
  });
}

/**
 * Builds a unified chronology sorted newest-first while strictly preserving
 * `origin` labels so user notes are never confused with official records.
 */
export function buildEvidenceChronology(observations = [], officialRecords = [], referenceDate = DEFAULT_POND_REFERENCE_DATE) {
  const items = [];
  for (const obs of observations) {
    items.push({
      id: obs.observationId || `obs-${obs.observedDate}-${items.length}`,
      date: obs.observedDate || '',
      origin: ORIGIN_TYPES.USER_NOTE,
      originLabel: ORIGIN_LABELS[ORIGIN_TYPES.USER_NOTE],
      title: OBSERVATION_CATEGORIES.find((c) => c.id === obs.category)?.label || 'Observation',
      jurisdictionTier: obs.jurisdictionTier || 'municipal',
      detail: obs.note || '',
      location: obs.generalLocation || '',
      evidenceRef: obs.evidenceRef || '',
      verificationStatus: 'user_note',
      isSynthetic: Boolean(obs.isSynthetic),
    });
  }
  for (const rec of officialRecords) {
    const freshness = evaluateRecordFreshness(rec, referenceDate);
    items.push({
      id: `rec-event-${rec.recordId}`,
      date: rec.effectiveDate || rec.publicationDate || rec.lastVerifiedAt || '',
      origin: ORIGIN_TYPES.OFFICIAL_RECORD,
      originLabel: ORIGIN_LABELS[ORIGIN_TYPES.OFFICIAL_RECORD],
      title: rec.title,
      jurisdictionTier: rec.jurisdictionTier,
      authority: rec.issuingAuthority,
      detail: rec.summary || '',
      sourceUrl: rec.sourceUrl || '',
      verificationStatus: freshness.status,
      isSynthetic: Boolean(rec.isSynthetic),
    });
  }
  return items.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}

/**
 * Creates a clean, privacy-safe empty draft state.
 */
export function createEmptyPondDraft(actorId = null) {
  return {
    schemaVersion: POND_SCHEMA_VERSION,
    actorId: actorId || null,
    consentGranted: false,
    selectedJurisdiction: 'municipal',
    pondLabel: '',
    maskedReferenceCode: '',
    checklistState: {},
    observations: INITIAL_SYNTHETIC_OBSERVATIONS.map((o) => ({ ...o })),
    updatedAt: null,
  };
}

/**
 * Migrates older or partial persisted draft objects safely.
 */
export function migratePondDraftState(raw) {
  const base = createEmptyPondDraft(raw?.actorId || null);
  if (!raw || typeof raw !== 'object') return base;
  const selectedJurisdiction = JURISDICTION_TIER_MAP[raw.selectedJurisdiction]
    ? raw.selectedJurisdiction
    : 'municipal';
  const checklistState = {};
  if (raw.checklistState && typeof raw.checklistState === 'object') {
    for (const [k, v] of Object.entries(raw.checklistState)) {
      if (typeof k === 'string' && typeof v === 'boolean') {
        checklistState[k.slice(0, 40)] = v;
      }
    }
  }
  const observations = Array.isArray(raw.observations)
    ? raw.observations
        .filter((o) => o && typeof o === 'object')
        .slice(0, 100)
        .map((o, idx) => ({
          observationId: sanitizePlainText(o.observationId || `obs-${idx + 1}`, { max: 60, multiline: false }),
          observedDate: sanitizePlainText(o.observedDate || '', { max: 20, multiline: false }),
          category: OBSERVATION_CATEGORIES.some((c) => c.id === o.category) ? o.category : 'boundary_change',
          jurisdictionTier: JURISDICTION_TIER_MAP[o.jurisdictionTier] ? o.jurisdictionTier : 'municipal',
          generalLocation: sanitizePlainText(o.generalLocation || '', { max: 140, multiline: false }),
          note: sanitizePlainText(o.note || '', { max: 500, multiline: true }),
          evidenceRef: sanitizePlainText(o.evidenceRef || '', { max: 80, multiline: false }),
          origin: ORIGIN_TYPES.USER_NOTE,
          isSynthetic: Boolean(o.isSynthetic),
          createdAt: sanitizePlainText(o.createdAt || '', { max: 40, multiline: false }),
        }))
    : base.observations;

  return {
    schemaVersion: POND_SCHEMA_VERSION,
    actorId: raw.actorId ? sanitizePlainText(String(raw.actorId), { max: 64, multiline: false }) : null,
    consentGranted: Boolean(raw.consentGranted),
    selectedJurisdiction,
    pondLabel: sanitizePlainText(raw.pondLabel || '', { max: 120, multiline: false }),
    maskedReferenceCode: sanitizePlainText(raw.maskedReferenceCode || '', { max: 40, multiline: false }),
    checklistState,
    observations,
    updatedAt: raw.updatedAt ? sanitizePlainText(String(raw.updatedAt), { max: 40, multiline: false }) : null,
  };
}

/**
 * Computes checklist completion strictly for the active authority tier.
 */
export function computeChecklistProgress(tierId, checklistState = {}) {
  const items = getJurisdictionChecklist(tierId);
  const required = items.filter((item) => item.requirement === 'required');
  const optional = items.filter((item) => item.requirement === 'optional');
  const completedRequired = required.filter((item) => Boolean(checklistState[item.id])).length;
  const completedOptional = optional.filter((item) => Boolean(checklistState[item.id])).length;
  const totalCompleted = completedRequired + completedOptional;
  return {
    tierId,
    totalItems: items.length,
    totalCompleted,
    requiredTotal: required.length,
    requiredCompleted: completedRequired,
    optionalTotal: optional.length,
    optionalCompleted: completedOptional,
    percent: items.length === 0 ? 0 : Math.round((totalCompleted / items.length) * 100),
  };
}

/**
 * Generates a redacted plain-text printable follow-up summary.
 */
export function buildPrintableSummary(
  draft = {},
  records = INITIAL_PUBLIC_RECORDS,
  referenceDate = DEFAULT_POND_REFERENCE_DATE
) {
  const tierId = JURISDICTION_TIER_MAP[draft.selectedJurisdiction] ? draft.selectedJurisdiction : 'municipal';
  const tier = JURISDICTION_TIER_MAP[tierId];
  const checklist = getJurisdictionChecklist(tierId);
  const progress = computeChecklistProgress(tierId, draft.checklistState);
  const scopedRecords = records.filter((r) => r.jurisdictionTier === tierId);
  const scopedObservations = (draft.observations || []).filter(
    (o) => !o.jurisdictionTier || o.jurisdictionTier === tierId
  );

  const lines = [
    'CIVIC HELP SETU — COMMUNITY POND ENCROACHMENT EVIDENCE & FOLLOW-UP PACKET',
    '==========================================================================',
    'NOTICE: Independent civic-information preparation summary.',
    'This document is NOT an official government filing, legal finding, or live case status.',
    `Generated reference date: ${referenceDate}`,
    `Authority boundary (isolated): ${tier.label} — ${tier.authorityBoundary}`,
    `Pond / general label: ${redactPondText(draft.pondLabel || 'Not entered (optional)')}`,
    `Masked acknowledgement ref: ${redactPondText(draft.maskedReferenceCode || 'None recorded')}`,
    '',
    `1. AUTHORITY-SCOPED CHECKLIST (${progress.totalCompleted}/${progress.totalItems} complete; required ${progress.requiredCompleted}/${progress.requiredTotal})`,
    '--------------------------------------------------------------------------',
  ];

  for (const item of checklist) {
    const done = Boolean(draft.checklistState?.[item.id]);
    lines.push(`[${done ? 'x' : ' '}] (${item.requirement.toUpperCase()}) ${item.label}`);
  }

  lines.push(
    '',
    '2. OFFICIAL PUBLIC RECORDS & FRESHNESS STATUS',
    '--------------------------------------------------------------------------'
  );

  if (scopedRecords.length === 0) {
    lines.push('No official public records registered for this authority boundary yet.');
  } else {
    for (const rec of scopedRecords) {
      const f = evaluateRecordFreshness(rec, referenceDate);
      lines.push(
        `- ${rec.title}${rec.isSynthetic ? ' [ILLUSTRATIVE]' : ''}`,
        `  Authority: ${rec.issuingAuthority}`,
        `  Status: ${f.meta.label} (${f.reason})`,
        `  Effective: ${rec.effectiveDate || rec.publicationDate || 'Unspecified'} | Last verified: ${rec.lastVerifiedAt || 'Not verified'}`,
        `  Source URL: ${rec.sourceUrl || 'Unavailable'}`
      );
      if (rec.caveat) lines.push(`  Caveat: ${redactPondText(rec.caveat)}`);
    }
  }

  lines.push(
    '',
    '3. USER-ENTERED DATED OBSERVATIONS (NOT OFFICIAL STATUS)',
    '--------------------------------------------------------------------------'
  );

  if (scopedObservations.length === 0) {
    lines.push('No dated observations logged for this authority boundary.');
  } else {
    for (const obs of scopedObservations) {
      const cat = OBSERVATION_CATEGORIES.find((c) => c.id === obs.category)?.label || obs.category;
      lines.push(
        `- [${obs.observedDate}] ${cat}${obs.isSynthetic ? ' [SYNTHETIC DEMO]' : ''}`,
        `  Location (general): ${redactPondText(obs.generalLocation || 'Unspecified')}`,
        `  Note: ${redactPondText(obs.note)}`,
        `  Evidence ref: ${redactPondText(obs.evidenceRef || 'None')}`
      );
    }
  }

  lines.push(
    '',
    'Privacy reminder: Do not attach Aadhaar, PAN, OTPs, passwords, bank details, or exact sensitive GPS pins.'
  );

  return lines.join('\n');
}

/**
 * Role-gated review & amendment-history engine for public pond records.
 */
export function createPondGovernanceEngine({
  initialRecords = INITIAL_PUBLIC_RECORDS,
  initialAuditLog = [],
} = {}) {
  const records = initialRecords.map((r) => ({
    ...r,
    versionHistory: Array.isArray(r.versionHistory) ? r.versionHistory.map((v) => ({ ...v })) : [],
  }));
  const auditLog = initialAuditLog.map((e) => ({ ...e }));

  function appendAudit(action, recordId, summary, actorLabel) {
    const entry = {
      auditId: `pond-aud-${auditLog.length + 1}`,
      sequence: auditLog.length + 1,
      timestamp: new Date().toISOString(),
      action,
      recordId,
      actor: sanitizePlainText(actorLabel || 'anonymous', { max: 80, multiline: false }),
      summary: redactPondText(summary).slice(0, 260),
    };
    auditLog.push(entry);
    return entry;
  }

  return {
    listRecords() {
      return records.map((r) => ({
        ...r,
        versionHistory: r.versionHistory.map((v) => ({ ...v })),
      }));
    },

    submitRecordDraft(input, { referenceDate = DEFAULT_POND_REFERENCE_DATE } = {}) {
      requirePermission('pondEncroachment.flag');
      const actorName = actorLabel('Citizen');
      const validation = validatePublicRecord(input, referenceDate);
      if (!validation.valid) {
        return { ok: false, reason: 'VALIDATION_FAILED', errors: validation.errors, warnings: validation.warnings };
      }

      const dupCheck = detectDuplicateRecords(records, validation.sanitized);
      if (dupCheck.hasDuplicates) {
        return {
          ok: false,
          reason: 'DUPLICATE_DETECTED',
          duplicates: dupCheck.duplicates,
          errors: ['Possible duplicate record detected. Review existing entries before submitting.'],
        };
      }

      const nowDay = referenceDate;
      const newRecord = {
        ...validation.sanitized,
        recordId: `rec-sub-${records.length + 1}`,
        isSynthetic: false,
        version: 1,
        versionHistory: [
          {
            version: 1,
            updatedAt: nowDay,
            status: validation.sanitized.verificationStatus,
            summary: 'Submitted for reviewer verification (not yet officially approved).',
            changedBy: actorName,
          },
        ],
      };

      records.push(newRecord);
      appendAudit('submit_draft', newRecord.recordId, `Draft submitted: ${newRecord.title}`, actorName);
      return { ok: true, record: { ...newRecord }, warnings: validation.warnings };
    },

    flagRecordIssue(recordId, { issueType = 'stale', note = '' } = {}) {
      requirePermission('pondEncroachment.flag');
      const actorName = actorLabel('Citizen');
      const record = records.find((r) => r.recordId === recordId);
      if (!record) return { ok: false, reason: 'NOT_FOUND' };

      const cleanNote = redactPondText(sanitizePlainText(note || '', { max: 280, multiline: false }));
      if (cleanNote.length < 5) {
        return { ok: false, reason: 'NOTE_REQUIRED', error: 'Provide a short factual reason (at least 5 characters).' };
      }

      const allowedFlags = new Set(['stale', 'conflicting', 'unavailable', 'incomplete', 'superseded']);
      const normalizedFlag = allowedFlags.has(issueType) ? issueType : 'stale';

      record.flaggedForReview = true;
      record.reviewFlags = Array.isArray(record.reviewFlags) ? [...record.reviewFlags] : [];
      record.reviewFlags.push({
        flagId: `flg-${record.reviewFlags.length + 1}`,
        issueType: normalizedFlag,
        note: cleanNote,
        flaggedAt: new Date().toISOString(),
        flaggedBy: actorName,
      });

      appendAudit('flag_issue', record.recordId, `Flagged as ${normalizedFlag}: ${cleanNote}`, actorName);
      return { ok: true, record: { ...record } };
    },

    reviewRecord(recordId, { action, reviewerNote = '', supersededBy = '' } = {}, { referenceDate = DEFAULT_POND_REFERENCE_DATE } = {}) {
      requirePermission('pondEncroachment.review');
      const actorName = actorLabel('Admin Reviewer');
      if (!VALID_REVIEW_ACTIONS.has(action)) {
        return { ok: false, reason: 'INVALID_ACTION' };
      }
      const record = records.find((r) => r.recordId === recordId);
      if (!record) return { ok: false, reason: 'NOT_FOUND' };

      const cleanNote = redactPondText(sanitizePlainText(reviewerNote || '', { max: 320, multiline: false }));
      if (cleanNote.length < 8) {
        return { ok: false, reason: 'NOTE_REQUIRED', error: 'Reviewer note (at least 8 characters) is required.' };
      }

      const statusByAction = {
        approve: { verificationStatus: 'verified', reviewStatus: 'approved', lastVerifiedAt: referenceDate },
        needs_correction: { verificationStatus: 'incomplete', reviewStatus: 'needs_correction' },
        mark_stale: { verificationStatus: 'stale', reviewStatus: 'needs_correction' },
        mark_conflicting: { verificationStatus: 'conflicting', reviewStatus: 'needs_correction' },
        mark_superseded: { verificationStatus: 'superseded', reviewStatus: 'approved', supersededBy: sanitizePlainText(supersededBy || '', { max: 60, multiline: false }) },
        mark_unavailable: { verificationStatus: 'unavailable', reviewStatus: 'needs_correction' },
        reject: { verificationStatus: 'unverified', reviewStatus: 'rejected' },
      };

      const patch = statusByAction[action];
      const nextVersion = (record.version || 1) + 1;
      record.verificationStatus = patch.verificationStatus;
      record.reviewStatus = patch.reviewStatus;
      if (patch.lastVerifiedAt) record.lastVerifiedAt = patch.lastVerifiedAt;
      if (patch.supersededBy) record.supersededBy = patch.supersededBy;
      record.flaggedForReview = action !== 'approve' && action !== 'mark_superseded';
      record.version = nextVersion;
      record.versionHistory.push({
        version: nextVersion,
        updatedAt: referenceDate,
        status: patch.verificationStatus,
        summary: cleanNote,
        changedBy: actorName,
      });

      appendAudit(`review_${action}`, record.recordId, cleanNote, actorName);
      return { ok: true, record: { ...record, versionHistory: record.versionHistory.map((v) => ({ ...v })) } };
    },

    getAuditLog() {
      requirePermission('pondEncroachment.audit');
      return auditLog.map((e) => ({ ...e }));
    },

    verifyAuditLogIntegrity() {
      for (let i = 0; i < auditLog.length; i += 1) {
        if (auditLog[i].sequence !== i + 1) {
          return { intact: false, brokenAtIndex: i };
        }
      }
      return { intact: true, totalEntries: auditLog.length };
    },
  };
}

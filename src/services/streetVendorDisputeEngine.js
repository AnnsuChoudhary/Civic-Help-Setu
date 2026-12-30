/**
 * Pure domain engine for the Street Vendor Certificate, Vending Zone and
 * Survey Record Dispute Planner (#4334).
 *
 * Shared symmetrically by the React workspace and the Vercel serverless API
 * handler. All relative imports carry explicit `.js` extensions for Node ESM
 * compatibility.
 */

import {
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_REASONS,
  CORRECTION_RESOLUTIONS,
  DISPUTE_ISSUE_LABELS,
  DISPUTE_ISSUE_TYPES,
  DISPUTE_TARGETS,
  EVIDENCE_CHECKLIST_TAGS,
  FOLLOWUP_LIMITS,
  FRESHNESS_MAX_AGE_DAYS,
  FRESHNESS_TIERS,
  JOURNEY_STATE_LABELS,
  JOURNEY_STATES,
  LOCAL_BODY_LABELS,
  LOCAL_BODY_OPTIONS,
  NOTICE_STATUS_LABELS,
  NOTICE_STATUS_OPTIONS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  REVIEW_ACTIONS,
  SORT_OPTIONS,
  SUBMISSION_KINDS,
  SURVEY_RECORD_STATE_LABELS,
  SURVEY_RECORD_STATES,
  VENDOR_CATEGORIES,
  VENDOR_CATEGORY_LABELS,
  VENDOR_DISPUTE_SCHEMA_VERSION,
  VENDING_ZONE_CLASSIFICATIONS,
  VENDING_ZONE_LABELS,
  VERIFICATION_STATUSES,
} from '../constants/streetVendorDispute.js';
import {
  STATE_LOCAL_VARIATIONS,
  VENDOR_DISPUTE_SOURCE_CATALOG,
  VENDOR_DISPUTE_SUPPORTED_STATES,
} from '../data/streetVendorDisputeCatalog.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { inspectStringForPII } from './piiLeakageGuardService.js';

const RECORD_ID_REGEX = /^SVD-[A-Z0-9]{2,6}-[A-Z0-9]{2,12}-\d{3}$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const AUTHORITY_ORDER = Object.freeze({
  central: 0,
  state: 1,
  district: 2,
  municipal: 3,
  tvc: 4,
});

const SENSITIVE_PATTERNS = Object.freeze([
  {
    type: 'aadhaar',
    label: '12-digit number (possible Aadhaar or identity number)',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  },
  {
    type: 'pan',
    label: 'PAN-like identifier',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi,
  },
  {
    type: 'phone',
    label: 'Mobile / telephone number',
    regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g,
  },
  {
    type: 'email',
    label: 'Email address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    type: 'bank_or_card',
    label: 'Long numeric sequence (possible bank account, card, or unmasked ID)',
    regex: /\b\d{9,18}\b/g,
  },
  {
    type: 'upi',
    label: 'UPI handle',
    regex: /\b[a-zA-Z0-9._-]{2,}@(ybl|okaxis|okhdfcbank|okicici|oksbi|paytm|upi|ibl|axl|synthupi)\b/gi,
  },
  {
    type: 'credential',
    label: 'Password, OTP, PIN, or CVV mention',
    regex: /\b(?:otp|password|passcode|pin|cvv)\b(?:\s*(?:is|:|=|-)\s*\S{2,}|\s+\d{3,})/gi,
  },
]);

const SEARCH_SYNONYMS = Object.freeze({
  survey: ['enumeration', 'roll', 'omission', 'missed', 'list', 'slips', 'svs'],
  omission: ['missed', 'excluded', 'left', 'survey', 'missing'],
  certificate: ['cov', 'vending', 'permit', 'renewal', 'category', 'stationary', 'mobile'],
  cov: ['certificate', 'vending', 'permit', 'renewal', 'category'],
  renewal: ['validity', 'expiry', 'fee', 'certificate', 'cov'],
  zone: ['vending', 'demarcation', 'restriction', 'no-vending', 'natural', 'market', 'boundary'],
  relocation: ['eviction', 'displacement', 'notice', 'alternative', '30', 'section'],
  eviction: ['relocation', 'notice', 'section', '3(3)', 'displacement'],
  seizure: ['goods', 'confiscation', 'inventory', 'memo', 'perishable', 'detained', 'cart'],
  tvc: ['committee', 'town', 'vending', 'minutes', 'ward', 'zonal'],
  grc: ['grievance', 'appeal', 'redressal', 'hearing', 'commissioner', 'nalsa'],
  svanidhi: ['loan', 'lor', 'recommendation', 'credit', 'bank', 'micro-credit'],
  delhi: ['dl', 'mcd', 'ndmc', 'pgms', '155305', 'cantonment', 'stvscheme'],
  mcd: ['delhi', '155305', 'stvendor', 'municipal'],
  ndmc: ['delhi', 'svs', 'minutes', 'new'],
  maharashtra: ['mh', 'mumbai', 'bmc', 'mcgm', 'aaple', 'sarkar'],
  mumbai: ['bmc', 'mcgm', 'maharashtra'],
  tamil: ['tn', 'chennai', 'gcc', 'cmcell', 'pgr'],
  chennai: ['gcc', 'tamil', 'pgr'],
  karnataka: ['ka', 'bengaluru', 'bbmp', 'ipgrs'],
  bengaluru: ['bbmp', 'karnataka'],
  uttar: ['up', 'jansunwai', 'igrs', 'duda', 'nagar'],
  railway: ['cantonment', 'metro', 'port', 'special', 'land', 'exclusion'],
});

export function parseStrictIsoDate(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = ISO_DATE_REGEX.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

export function isValidIsoDate(value) {
  return parseStrictIsoDate(value) !== null;
}

function toDayUtc(referenceDate) {
  if (referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())) {
    return new Date(
      Date.UTC(
        referenceDate.getUTCFullYear(),
        referenceDate.getUTCMonth(),
        referenceDate.getUTCDate()
      )
    );
  }
  if (typeof referenceDate === 'string') {
    const parsed = parseStrictIsoDate(referenceDate);
    if (parsed) return parsed;
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function scanForSensitiveInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasSensitiveData: false, findings: [] };
  }
  const findings = [];
  const seen = new Set();
  // Official .gov.in/.nic.in citation URLs (e.g. bitstream IDs or long paths) should not
  // trigger numeric ID or high-entropy token false positives when scanning exported summaries.
  const textWithoutOfficialGovUrls = text.replace(
    /https?:\/\/(?:[a-z0-9-]+\.)+(?:gov|nic)\.in(?:\/[^\s|)]*)?/gi,
    ' '
  );

  for (const pattern of SENSITIVE_PATTERNS) {
    pattern.regex.lastIndex = 0;
    const targetText = pattern.type === 'bank_or_card' ? textWithoutOfficialGovUrls : text;
    if (pattern.regex.test(targetText) && !seen.has(pattern.type)) {
      seen.add(pattern.type);
      findings.push({ type: pattern.type, label: pattern.label });
    }
  }

  const guardCheck = inspectStringForPII(textWithoutOfficialGovUrls);
  if (!guardCheck.clean) {
    for (const v of guardCheck.violations) {
      const normalized = v.type.toLowerCase();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        findings.push({ type: normalized, label: v.type.replaceAll('_', ' ') });
      }
    }
  }

  return {
    hasSensitiveData: findings.length > 0,
    findings,
  };
}

export function validateVendorCatalogRecord(record, knownIds = null) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: ['Catalog record must be a non-null object.'] };
  }

  if (typeof record.id !== 'string' || !RECORD_ID_REGEX.test(record.id)) {
    errors.push('Record id must match SVD-<AREA>-<AUTH>-<NNN>.');
  }
  if (record.schemaVersion !== VENDOR_DISPUTE_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion "${String(record.schemaVersion)}".`);
  }
  if (!Number.isInteger(record.recordVersion) || record.recordVersion < 1) {
    errors.push('recordVersion must be a positive integer.');
  }
  if (typeof record.title !== 'string' || !record.title.trim()) {
    errors.push('title is required.');
  }
  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`Invalid authorityLevel "${String(record.authorityLevel)}".`);
  }
  if (!RECORD_CATEGORIES.includes(record.category)) {
    errors.push(`Invalid category "${String(record.category)}".`);
  }
  if (!VERIFICATION_STATUSES.includes(record.verificationStatus)) {
    errors.push(`Invalid verificationStatus "${String(record.verificationStatus)}".`);
  }
  if (!FRESHNESS_TIERS.includes(record.freshnessTier)) {
    errors.push(`Invalid freshnessTier "${String(record.freshnessTier)}".`);
  }
  if (typeof record.officialRequirement !== 'string' || !record.officialRequirement.trim()) {
    errors.push('officialRequirement is required.');
  }
  if (typeof record.explanatoryGuidance !== 'string' || !record.explanatoryGuidance.trim()) {
    errors.push('explanatoryGuidance is required.');
  }
  if (
    !Array.isArray(record.supportedIssueTypes) ||
    record.supportedIssueTypes.some((t) => !DISPUTE_ISSUE_TYPES.includes(t))
  ) {
    errors.push('supportedIssueTypes must be an array of valid issue types.');
  }

  if (!record.jurisdiction || typeof record.jurisdiction !== 'object') {
    errors.push('jurisdiction object is required.');
  } else {
    if (!AUTHORITY_LEVELS.includes(record.jurisdiction.scope)) {
      errors.push('jurisdiction.scope must be a valid authority level.');
    }
    if (typeof record.jurisdiction.state !== 'string' || !record.jurisdiction.state.trim()) {
      errors.push('jurisdiction.state is required.');
    }
  }

  if (!record.source || typeof record.source !== 'object') {
    errors.push('source metadata object is required.');
  } else {
    const s = record.source;
    if (typeof s.title !== 'string' || !s.title.trim()) errors.push('source.title is required.');
    if (typeof s.issuingAuthority !== 'string' || !s.issuingAuthority.trim()) {
      errors.push('source.issuingAuthority is required.');
    }
    if (typeof s.jurisdiction !== 'string' || !s.jurisdiction.trim()) {
      errors.push('source.jurisdiction is required.');
    }
    if (s.url !== null) {
      const safe = safeHttpUrl(s.url);
      if (!safe || !safe.startsWith('https://')) {
        errors.push('source.url must be null or a valid https:// URL.');
      }
    }
    if (s.publicationDate !== null && !isValidIsoDate(s.publicationDate)) {
      errors.push('source.publicationDate must be null or a valid YYYY-MM-DD date.');
    }
    if (s.effectiveDate !== null && !isValidIsoDate(s.effectiveDate)) {
      errors.push('source.effectiveDate must be null or a valid YYYY-MM-DD date.');
    }
    if (s.lastVerifiedDate !== null && !isValidIsoDate(s.lastVerifiedDate)) {
      errors.push('source.lastVerifiedDate must be null or a valid YYYY-MM-DD date.');
    }
    if (s.publicationDate && s.effectiveDate) {
      const pub = parseStrictIsoDate(s.publicationDate);
      const eff = parseStrictIsoDate(s.effectiveDate);
      if (pub && eff && eff < pub) {
        errors.push('source.effectiveDate cannot precede source.publicationDate.');
      }
    }
  }

  if (record.nextRecordId !== undefined && record.nextRecordId !== null) {
    if (typeof record.nextRecordId !== 'string' || !RECORD_ID_REGEX.test(record.nextRecordId)) {
      errors.push('nextRecordId must be null or a valid catalog ID.');
    } else if (record.nextRecordId === record.id) {
      errors.push('nextRecordId cannot self-reference.');
    } else if (knownIds && !knownIds.has(record.nextRecordId)) {
      errors.push(`Broken cross-record reference nextRecordId "${record.nextRecordId}".`);
    }
  }

  if (record.relatedRecordIds !== undefined) {
    if (!Array.isArray(record.relatedRecordIds)) {
      errors.push('relatedRecordIds must be an array when provided.');
    } else {
      for (const relId of record.relatedRecordIds) {
        if (typeof relId !== 'string' || !RECORD_ID_REGEX.test(relId)) {
          errors.push(`Invalid relatedRecordId "${String(relId)}".`);
        } else if (relId === record.id) {
          errors.push('relatedRecordIds cannot self-reference.');
        } else if (knownIds && !knownIds.has(relId)) {
          errors.push(`Broken cross-record reference relatedRecordIds "${relId}".`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function stableRecordSignature(record) {
  return JSON.stringify({
    id: record.id,
    recordVersion: record.recordVersion,
    authorityLevel: record.authorityLevel,
    category: record.category,
    url: record.source?.url || null,
    lastVerifiedDate: record.source?.lastVerifiedDate || null,
    officialRequirement: record.officialRequirement,
    verificationStatus: record.verificationStatus,
  });
}

function canonicalUrlScopeKey(record) {
  if (!record?.source?.url) return null;
  return `${record.authorityLevel}|${record.jurisdiction?.state || ''}|${record.jurisdiction?.municipality || ''}|${record.source.url.trim().toLowerCase()}`;
}

/**
 * Idempotent batch importer that prevents duplicate record IDs and conflicting
 * canonical URL/jurisdiction duplicates without silent overwrites.
 */
export function importVendorCatalogBatch(existingCatalog = [], incomingRecords = []) {
  const baseList = Array.isArray(existingCatalog) ? [...existingCatalog] : [];
  const byId = new Map(baseList.map((r) => [r.id, r]));
  const urlScopes = new Map();
  for (const rec of baseList) {
    const key = canonicalUrlScopeKey(rec);
    if (key) urlScopes.set(key, rec.id);
  }

  const knownIds = new Set(baseList.map((r) => r.id));
  for (const candidate of incomingRecords || []) {
    if (candidate && typeof candidate.id === 'string') {
      knownIds.add(candidate.id);
    }
  }

  const imported = [];
  const skippedIdempotent = [];
  const rejected = [];

  for (const candidate of incomingRecords || []) {
    const check = validateVendorCatalogRecord(candidate, knownIds);
    if (!check.valid) {
      rejected.push({ id: candidate?.id || 'UNKNOWN', errors: check.errors });
      continue;
    }

    const existing = byId.get(candidate.id);
    if (existing) {
      if (stableRecordSignature(existing) === stableRecordSignature(candidate)) {
        skippedIdempotent.push({ id: candidate.id, reason: 'Identical version already imported.' });
      } else {
        rejected.push({
          id: candidate.id,
          errors: [
            `Duplicate stable ID "${candidate.id}" conflicts with existing version ${existing.recordVersion}. Use maintainer revision instead of overwriting.`,
          ],
        });
      }
      continue;
    }

    const scopeKey = canonicalUrlScopeKey(candidate);
    if (scopeKey && urlScopes.has(scopeKey)) {
      rejected.push({
        id: candidate.id,
        errors: [
          `Duplicate source URL in identical jurisdiction scope already registered under ${urlScopes.get(scopeKey)}.`,
        ],
      });
      continue;
    }

    byId.set(candidate.id, candidate);
    if (scopeKey) urlScopes.set(scopeKey, candidate.id);
    imported.push(candidate);
  }

  return {
    imported,
    skippedIdempotent,
    rejected,
    catalog: [...byId.values()],
  };
}

export function evaluateRecordFreshness(record, referenceDate = new Date()) {
  const maxAgeDays = FRESHNESS_MAX_AGE_DAYS[record.freshnessTier] ?? 90;
  const verifiedDateStr = record.source?.lastVerifiedDate || null;
  if (!verifiedDateStr) {
    return {
      isStale: true,
      ageDays: null,
      maxAgeDays,
      freshnessState: 'unverified_date',
      warning: 'Verification date is not recorded. Do not treat as confirmed current guidance.',
    };
  }

  const verifiedDt = parseStrictIsoDate(verifiedDateStr);
  if (!verifiedDt) {
    return {
      isStale: true,
      ageDays: null,
      maxAgeDays,
      freshnessState: 'unverified_date',
      warning: 'Verification date format is invalid.',
    };
  }

  const refDt = toDayUtc(referenceDate);
  const diffDays = Math.floor((refDt.getTime() - verifiedDt.getTime()) / MS_PER_DAY);
  if (diffDays < 0) {
    return {
      isStale: true,
      ageDays: diffDays,
      maxAgeDays,
      freshnessState: 'future_date',
      warning: `Verification date (${verifiedDateStr}) is in the future; review required before citing as current.`,
    };
  }

  const isStale = diffDays > maxAgeDays;
  return {
    isStale,
    ageDays: diffDays,
    maxAgeDays,
    freshnessState: isStale ? 'stale' : 'current',
    warning: isStale
      ? `Last verified ${diffDays} days ago (exceeds ${maxAgeDays}-day review interval). Confirm directly with issuing authority.`
      : null,
  };
}

export function getVendorDisputeCatalog({
  catalog = VENDOR_DISPUTE_SOURCE_CATALOG,
  reviewOverlays = {},
  referenceDate = new Date(),
  includeRetired = false,
} = {}) {
  const results = [];
  for (const baseRecord of catalog) {
    const overlay = reviewOverlays[baseRecord.id] || null;
    const effectiveStatus = overlay?.statusOverride || baseRecord.verificationStatus;
    if (!includeRetired && effectiveStatus === 'retired') {
      continue;
    }

    const effectiveUrl =
      overlay?.correctedUrl !== undefined ? overlay.correctedUrl : baseRecord.source.url;
    const effectiveVerifiedDate =
      overlay?.correctedLastVerifiedDate !== undefined && overlay?.correctedLastVerifiedDate !== null
        ? overlay.correctedLastVerifiedDate
        : baseRecord.source.lastVerifiedDate;
    const effectiveRequirement =
      overlay?.correctedRequirement || baseRecord.officialRequirement;

    const mergedRecord = {
      ...baseRecord,
      recordVersion: overlay?.recordVersion || baseRecord.recordVersion,
      verificationStatus: effectiveStatus,
      officialRequirement: effectiveRequirement,
      source: {
        ...baseRecord.source,
        url: effectiveUrl,
        lastVerifiedDate: effectiveVerifiedDate,
      },
      reviewMeta: {
        revision: overlay?.revision ?? 0,
        lastAction: overlay?.lastAction || null,
        lastReviewedAt: overlay?.lastReviewedAt || null,
        lastReviewedBy: overlay?.lastReviewedBy || null,
        lastReason: overlay?.lastReason || null,
        pendingFlag: Boolean(overlay?.pendingFlag),
      },
    };

    const freshness = evaluateRecordFreshness(mergedRecord, referenceDate);
    const canPresentAsCurrentVerified =
      effectiveStatus === 'verified' &&
      !freshness.isStale &&
      freshness.freshnessState === 'current' &&
      Boolean(mergedRecord.source.url);

    results.push({
      ...mergedRecord,
      freshness,
      canPresentAsCurrentVerified,
    });
  }
  return results;
}

function tokenizeQuery(query) {
  return String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

export function searchVendorRecords(catalog = [], filters = {}) {
  const {
    query = '',
    state = '',
    authorityLevel = '',
    category = '',
    issueType = '',
    recordId = '',
    verificationStatus = '',
    freshnessState = '',
    sortBy = 'relevance',
  } = filters;

  const trimmedQuery = String(query || '').trim();
  const tokens = tokenizeQuery(trimmedQuery);
  const effectiveSort = SORT_OPTIONS.includes(sortBy) ? sortBy : 'relevance';

  const matched = [];
  for (const record of catalog) {
    if (state && state !== 'All') {
      if (state === 'Other / Unlisted State or UT') {
        if (record.jurisdiction.state !== 'All-India / Central') continue;
      } else if (
        record.jurisdiction.state !== state &&
        record.jurisdiction.state !== 'All-India / Central'
      ) {
        continue;
      }
    }
    if (authorityLevel && record.authorityLevel !== authorityLevel) continue;
    if (category && record.category !== category) continue;
    if (
      issueType &&
      issueType !== 'not_selected' &&
      !record.supportedIssueTypes.includes(issueType)
    ) {
      continue;
    }
    if (recordId && record.id !== recordId) continue;
    if (verificationStatus && record.verificationStatus !== verificationStatus) continue;
    if (freshnessState && record.freshness?.freshnessState !== freshnessState) continue;

    let score = 0;
    const matchReasons = [];

    if (tokens.length > 0) {
      const idLower = record.id.toLowerCase();
      const titleLower = record.title.toLowerCase();
      const authLower = record.source.issuingAuthority.toLowerCase();
      const jurisLower = `${record.jurisdiction.state} ${record.jurisdiction.municipality || ''} ${record.source.jurisdiction}`.toLowerCase();
      const bodyLower = `${record.officialRequirement} ${record.explanatoryGuidance} ${record.limitationNotice || ''}`.toLowerCase();

      for (const token of tokens) {
        let hit = false;
        if (idLower.includes(token)) {
          score += 12;
          hit = true;
          matchReasons.push(`Matched ID "${token}"`);
        }
        if (titleLower.includes(token)) {
          score += 8;
          hit = true;
          matchReasons.push(`Matched "${token}" in title`);
        }
        if (authLower.includes(token) || jurisLower.includes(token)) {
          score += 6;
          hit = true;
          matchReasons.push(`Matched "${token}" in authority/jurisdiction`);
        }
        if (bodyLower.includes(token)) {
          score += 3;
          hit = true;
          matchReasons.push(`Matched "${token}" in guidance/requirements`);
        }

        if (!hit && SEARCH_SYNONYMS[token]) {
          const matchedSyn = SEARCH_SYNONYMS[token].find(
            (syn) => titleLower.includes(syn) || jurisLower.includes(syn) || bodyLower.includes(syn)
          );
          if (matchedSyn) {
            score += 2;
            matchReasons.push(`Matched related term "${matchedSyn}" for "${token}"`);
          }
        }
      }

      if (score === 0) continue;
    } else {
      score = record.canPresentAsCurrentVerified ? 5 : 2;
    }

    if (state && state !== 'All' && record.jurisdiction.state === state) {
      score += 4;
      matchReasons.push(`State match: ${state}`);
    }
    if (issueType && issueType !== 'not_selected' && record.supportedIssueTypes.includes(issueType)) {
      score += 3;
      matchReasons.push(`Issue type match: ${DISPUTE_ISSUE_LABELS[issueType] || issueType}`);
    }
    if (record.canPresentAsCurrentVerified) {
      score += 2;
    }

    const uniqueReasons = [...new Set(matchReasons)];
    if (uniqueReasons.length === 0) {
      uniqueReasons.push(`Included under ${AUTHORITY_LEVEL_LABELS[record.authorityLevel] || record.authorityLevel}`);
    }

    matched.push({
      ...record,
      relevanceScore: score,
      matchReasons: uniqueReasons,
    });
  }

  matched.sort((a, b) => {
    if (effectiveSort === 'authority_tier') {
      const diff = (AUTHORITY_ORDER[a.authorityLevel] ?? 9) - (AUTHORITY_ORDER[b.authorityLevel] ?? 9);
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    }
    if (effectiveSort === 'last_verified_desc') {
      const da = a.source?.lastVerifiedDate || '';
      const db = b.source?.lastVerifiedDate || '';
      if (da !== db) return db.localeCompare(da);
      return a.id.localeCompare(b.id);
    }
    if (effectiveSort === 'id_asc') {
      return a.id.localeCompare(b.id);
    }
    // relevance (deterministic tie-break by authority tier then ID)
    if (b.relevanceScore !== a.relevanceScore) {
      return b.relevanceScore - a.relevanceScore;
    }
    const authDiff = (AUTHORITY_ORDER[a.authorityLevel] ?? 9) - (AUTHORITY_ORDER[b.authorityLevel] ?? 9);
    return authDiff !== 0 ? authDiff : a.id.localeCompare(b.id);
  });

  return {
    items: matched,
    totalCount: matched.length,
    rankingExplanation:
      effectiveSort === 'relevance'
        ? 'Ordered deterministically by query/jurisdiction match score, then authority level, then catalog ID. Search rank never infers certificate eligibility or legal merit.'
        : `Ordered deterministically by "${effectiveSort}" with catalog ID tie-breaking. Never infers eligibility or official status.`,
  };
}

export function mapDisputeToAuthorities(formInput = {}, catalog = VENDOR_DISPUTE_SOURCE_CATALOG) {
  const state = formInput.state || 'All-India / Central';
  const isUnlistedState =
    state === 'Other / Unlisted State or UT' ||
    !VENDOR_DISPUTE_SUPPORTED_STATES.includes(state);
  const localBodyType = LOCAL_BODY_OPTIONS.includes(formInput.localBodyType)
    ? formInput.localBodyType
    : 'unknown';
  const issueType = DISPUTE_ISSUE_TYPES.includes(formInput.issueType)
    ? formInput.issueType
    : 'not_selected';
  const zoneClassification = VENDING_ZONE_CLASSIFICATIONS.includes(formInput.zoneClassification)
    ? formInput.zoneClassification
    : 'unknown';

  const byLevel = {
    central: [],
    state: [],
    district: [],
    municipal: [],
    tvc: [],
  };

  for (const record of catalog) {
    if (record.verificationStatus === 'retired') continue;
    const recState = record.jurisdiction?.state || 'All-India / Central';
    const stateMatch =
      recState === 'All-India / Central' || (!isUnlistedState && recState === state);
    if (!stateMatch) continue;
    if (byLevel[record.authorityLevel]) {
      byLevel[record.authorityLevel].push(record);
    }
  }

  const stateVariation =
    !isUnlistedState && STATE_LOCAL_VARIATIONS[state]
      ? STATE_LOCAL_VARIATIONS[state]
      : STATE_LOCAL_VARIATIONS['All-India / Central'];

  const stepAuthorityMap = [
    {
      step: '1. Verify survey roll & acknowledgement',
      competentAuthority:
        localBodyType === 'ndmc_or_cantonment'
          ? 'NDMC / Cantonment Board TVC Cell'
          : 'Municipal Corporation / ULB Town Vending Committee (TVC) Cell',
      tier: 'municipal',
      note: 'Confirm your name/serial entry, survey round date, and local objection window directly from the municipal notice board or portal.',
    },
    {
      step: '2. Confirm Certificate of Vending (CoV) & separate PM SVANidhi',
      competentAuthority: 'Town Vending Committee (TVC) & Municipal Licensing / NULM Cell',
      tier: 'tvc',
      note: 'CoV category (stationary/mobile/weekly) and renewal terms come from the TVC/ULB; PM SVANidhi only handles bank working-capital credit.',
    },
    {
      step: '3. Check vending-zone & land-owning agency boundary',
      competentAuthority:
        localBodyType === 'special_land_authority' || zoneClassification === 'special_land_agency'
          ? 'Special Land-Owning Authority (Railways / Metro / Cantonment / Port) vs ULB'
          : 'Municipal Vending Plan & Zonal Town Vending Committee',
      tier: 'tvc',
      note:
        zoneClassification === 'special_land_agency'
          ? 'Section 1(4) excludes Railway land; check parcel boundary records before submitting a municipal TVC claim.'
          : 'Confirm whether the street is designated restriction-free, restricted time-band, or notified no-vending.',
    },
    {
      step: '4. Seek official review or file written objection / seizure release',
      competentAuthority: 'State Grievance Redressal Committee (Section 20) & Municipal Commissioner',
      tier: 'district',
      note: 'Use the municipal inward counter, State grievance portal, or GRC counter; district GRC hearing schedules must be verified locally.',
    },
  ];

  const warnings = [];
  if (isUnlistedState) {
    warnings.push(
      `Curated state/municipal links for "${state}" are not yet verified in this planner. Only central baseline references are shown — never substitute another state's portal.`
    );
  }
  if (state === 'Delhi') {
    warnings.push(
      'Delhi jurisdiction is split across MCD, NDMC, and Delhi Cantonment Board. Confirm which local body covers your street before filing.'
    );
  }
  if (localBodyType === 'special_land_authority' || zoneClassification === 'special_land_agency') {
    warnings.push(
      'Special land-owning boundary selected: verify whether the site is municipal street land or Railway/Cantonment/Metro/Port property.'
    );
  }
  if (issueType === 'svanidhi_vs_cov_confusion') {
    warnings.push(
      'PM SVANidhi Letter of Recommendation (LoR) / loan records do NOT replace a statutory Certificate of Vending (CoV).'
    );
  }

  return {
    state,
    isUnlistedState,
    stateVariation,
    byLevel,
    stepAuthorityMap,
    warnings,
  };
}

export function evaluateVendorDisputePlan(formInput = {}, options = {}) {
  const catalog = options.catalog || getVendorDisputeCatalog({ referenceDate: options.referenceDate });
  const state = sanitizePlainText(formInput.state || 'Delhi', { max: 80, multiline: false });
  const issueType = DISPUTE_ISSUE_TYPES.includes(formInput.issueType)
    ? formInput.issueType
    : 'not_selected';
  const vendorCategory = VENDOR_CATEGORIES.includes(formInput.vendorCategory)
    ? formInput.vendorCategory
    : 'not_recorded';
  const zoneClassification = VENDING_ZONE_CLASSIFICATIONS.includes(formInput.zoneClassification)
    ? formInput.zoneClassification
    : 'unknown';
  const localBodyType = LOCAL_BODY_OPTIONS.includes(formInput.localBodyType)
    ? formInput.localBodyType
    : 'unknown';
  const surveyRecordState = SURVEY_RECORD_STATES.includes(formInput.surveyRecordState)
    ? formInput.surveyRecordState
    : 'unknown';
  const noticeStatus = NOTICE_STATUS_OPTIONS.includes(formInput.noticeStatus)
    ? formInput.noticeStatus
    : 'none_received';
  const journeyState = JOURNEY_STATES.includes(formInput.journeyState)
    ? formInput.journeyState
    : 'preparing_records';

  const surveyDate = isValidIsoDate(formInput.surveyDate) ? formInput.surveyDate.trim() : '';
  const noticeDate = isValidIsoDate(formInput.noticeDate) ? formInput.noticeDate.trim() : '';
  const relocationDate = isValidIsoDate(formInput.relocationDate) ? formInput.relocationDate.trim() : '';
  const seizureDate = isValidIsoDate(formInput.seizureDate) ? formInput.seizureDate.trim() : '';
  const followupDate = isValidIsoDate(formInput.followupDate) ? formInput.followupDate.trim() : '';

  const wardOrMarketLabel = sanitizePlainText(formInput.wardOrMarketLabel || '', {
    max: FOLLOWUP_LIMITS.maxLocationLength,
    multiline: false,
  });
  const userNotes = sanitizePlainText(formInput.userNotes || '', {
    max: FOLLOWUP_LIMITS.maxNoteLength,
    multiline: true,
  });
  const evidenceTags = Array.isArray(formInput.evidenceTags)
    ? formInput.evidenceTags.filter((t) => EVIDENCE_CHECKLIST_TAGS.includes(t))
    : [];

  const observations = [];
  const conflicts = [];
  const missingInputs = [];

  if (issueType === 'not_selected') {
    missingInputs.push('Select your primary dispute or record check (survey omission, CoV, zone, relocation, or seizure).');
  }
  if (localBodyType === 'unknown') {
    missingInputs.push('Confirm which urban local body / committee issued the survey slip or notice.');
  }
  if (surveyRecordState === 'unknown') {
    missingInputs.push('Record whether your entry appears in the published survey list or if a survey slip is held.');
  }

  if (surveyRecordState === 'omitted_from_published_list') {
    observations.push(
      'Observation: Marked omitted from published survey list despite local vending or enumeration. Prepare survey slip/challan copies to request written verification or correction from the TVC.'
    );
  } else if (surveyRecordState === 'included_with_errors') {
    observations.push(
      'Observation: Survey entry exists with mismatched category, zone, or spelling. Request written amendment through the TVC correction window.'
    );
  } else if (surveyRecordState === 'survey_not_yet_conducted') {
    observations.push(
      'Observation: No published TVC survey list reported yet. Note Section 3(3) safeguard framing in the Act and check with the municipal ULB when survey enumeration is scheduled.'
    );
  }

  if (Boolean(formInput.svanidhiLorUsedAsCov) || issueType === 'svanidhi_vs_cov_confusion') {
    observations.push(
      'Scope distinction: PM SVANidhi LoR / loan documentation relates to bank working-capital credit and does not establish Certificate of Vending (CoV) allotment or vending-zone permission.'
    );
  }

  if (noticeStatus === 'written_notice_under_30_days_or_undated') {
    conflicts.push(
      'Notice timeline check: Marked under 30 days, undated, or missing alternative site specification. Compare the written notice text with Section 18(2) and your State scheme for TVC/GRC review.'
    );
  } else if (noticeStatus === 'verbal_warning_no_written_notice') {
    conflicts.push(
      'Written record gap: Reported verbal removal direction without a written order or seal. Request written notice details and record date/location facts neutrally.'
    );
  } else if (noticeStatus === 'seizure_without_inventory_memo') {
    conflicts.push(
      'Seizure receipt gap: Goods detention reported without a signed inventory memo. Section 19 requires an inventory list; document dated facts and check the municipal enforcement receipt counter.'
    );
  }

  if (surveyDate && noticeDate && noticeDate < surveyDate) {
    conflicts.push(
      `Date conflict noted for verification: Notice date (${noticeDate}) precedes recorded survey date (${surveyDate}). Verify which survey round or notice number applies.`
    );
  }
  if (noticeDate && relocationDate && relocationDate < noticeDate) {
    conflicts.push(
      `Date conflict noted for verification: Relocation/compliance date (${relocationDate}) precedes notice date (${noticeDate}).`
    );
  }
  if (noticeDate && relocationDate && relocationDate >= noticeDate) {
    const nMs = parseStrictIsoDate(noticeDate)?.getTime();
    const rMs = parseStrictIsoDate(relocationDate)?.getTime();
    if (nMs !== undefined && rMs !== undefined) {
      const gapDays = Math.floor((rMs - nMs) / MS_PER_DAY);
      if (gapDays < 30) {
        observations.push(
          `Window note: ${gapDays} calendar day(s) recorded between notice date and relocation date (note 30-day baseline in Section 18(2) subject to State rules).`
        );
      }
    }
  }
  if (seizureDate && !evidenceTags.includes('seizure_inventory_memo')) {
    observations.push(
      'Seizure follow-up note: A seizure date is recorded, but the inventory memo tag is not checked. Confirm whether an inventory receipt was issued.'
    );
  }

  const piiScan = scanForSensitiveInput(`${wardOrMarketLabel} ${userNotes}`);
  const authorityMap = mapDisputeToAuthorities(
    { state, localBodyType, issueType, zoneClassification },
    catalog
  );

  return {
    issueType,
    issueLabel: DISPUTE_ISSUE_LABELS[issueType] || DISPUTE_ISSUE_LABELS.not_selected,
    vendorCategory,
    vendorCategoryLabel: VENDOR_CATEGORY_LABELS[vendorCategory] || 'Not recorded',
    zoneClassification,
    zoneLabel: VENDING_ZONE_LABELS[zoneClassification] || VENDING_ZONE_LABELS.unknown,
    localBodyType,
    localBodyLabel: LOCAL_BODY_LABELS[localBodyType] || LOCAL_BODY_LABELS.unknown,
    surveyRecordState,
    surveyRecordLabel: SURVEY_RECORD_STATE_LABELS[surveyRecordState] || 'Not checked yet',
    noticeStatus,
    noticeLabel: NOTICE_STATUS_LABELS[noticeStatus] || NOTICE_STATUS_LABELS.none_received,
    journeyState,
    journeyStateLabel: JOURNEY_STATE_LABELS[journeyState] || JOURNEY_STATE_LABELS.preparing_records,
    dates: { surveyDate, noticeDate, relocationDate, seizureDate, followupDate },
    wardOrMarketLabel,
    userNotes,
    evidenceTags,
    observations,
    conflicts,
    missingInputs,
    piiScan,
    authorityMap,
  };
}

export function generateVendorDisputeSummary(
  planEval,
  formInput = {},
  { evidenceItems = [], checkedIds = {}, generatedAt = new Date().toISOString() } = {}
) {
  const catalog = planEval?.authorityMap
    ? [
        ...planEval.authorityMap.byLevel.central,
        ...planEval.authorityMap.byLevel.state,
        ...planEval.authorityMap.byLevel.district,
        ...planEval.authorityMap.byLevel.municipal,
        ...planEval.authorityMap.byLevel.tvc,
      ]
    : [];

  const verifiedCitations = catalog.filter((r) => r.canPresentAsCurrentVerified);
  const caveatCitations = catalog.filter((r) => !r.canPresentAsCurrentVerified);

  const lines = [
    'CIVIC HELP SETU — STREET VENDOR RECORD & DISPUTE PREPARATION SUMMARY',
    `Generated on: ${generatedAt.slice(0, 10)} (User-reviewed local draft; NOT an official submission)`,
    `Notice: ${PRIVACY_AND_BOUNDARY_NOTICES.nonSubmission}`,
    `Boundary: ${PRIVACY_AND_BOUNDARY_NOTICES.nonAdjudication}`,
    '',
    '1. CASE CONTEXT (USER-ENTERED OBSERVATIONS — UNVERIFIED BY AUTHORITY)',
    `- State / UT: ${formInput.state || 'Not specified'}`,
    `- Local body / committee type: ${planEval.localBodyLabel}`,
    `- Primary issue check: ${planEval.issueLabel}`,
    `- Vendor category: ${planEval.vendorCategoryLabel}`,
    `- Vending zone status: ${planEval.zoneLabel}`,
    `- Survey record status: ${planEval.surveyRecordLabel}`,
    `- Notice / detention status: ${planEval.noticeLabel}`,
    `- Current workflow stage: ${planEval.journeyStateLabel}`,
    `- Market / ward context (masked): ${planEval.wardOrMarketLabel || 'Not provided'}`,
    '',
    '2. DATES RECORDED BY USER',
    `- Survey date: ${planEval.dates.surveyDate || 'Not recorded'}`,
    `- Notice date: ${planEval.dates.noticeDate || 'Not recorded'}`,
    `- Stated relocation / compliance date: ${planEval.dates.relocationDate || 'Not recorded'}`,
    `- Detention / seizure date: ${planEval.dates.seizureDate || 'Not recorded'}`,
    `- Planned follow-up date: ${planEval.dates.followupDate || 'Not recorded'}`,
    '',
    '3. NEUTRAL PREPARATION OBSERVATIONS & CONFLICTS TO VERIFY',
  ];

  if (planEval.conflicts.length === 0 && planEval.observations.length === 0) {
    lines.push('- No procedural or date conflicts flagged from current entries.');
  } else {
    for (const c of planEval.conflicts) lines.push(`- [Verify] ${c}`);
    for (const o of planEval.observations) lines.push(`- [Note] ${o}`);
  }

  lines.push('');
  lines.push('4. USER-ENTERED PRIVATE NOTES (UNVERIFIED OBSERVATION)');
  lines.push(planEval.userNotes ? planEval.userNotes : '(None recorded)');

  lines.push('');
  lines.push('5. PRIVATE EVIDENCE & CHECKLIST INVENTORY (FILES KEPT ON DEVICE ONLY)');
  const checkedCount = Object.values(checkedIds || {}).filter(Boolean).length;
  lines.push(`- Checklist items verified by user: ${checkedCount}`);
  if (evidenceItems.length === 0) {
    lines.push('- Local attachment files: None added.');
  } else {
    for (const item of evidenceItems) {
      lines.push(
        `- ${item.fileName} (${item.mimeType}, ${item.sizeLabel}, metadata status: ${item.metadataRemovalStatus})`
      );
    }
  }

  lines.push('');
  lines.push('6. VERIFIED CURRENT OFFICIAL SOURCES (CITED FOR EXTERNAL HAND-OFF)');
  if (verifiedCitations.length === 0) {
    lines.push('- No current verified local portal links for this selection; confirm directly with the municipal TVC.');
  } else {
    for (const rec of verifiedCitations) {
      lines.push(
        `- [${rec.id}] ${rec.source.title} | Authority: ${rec.source.issuingAuthority} | Jurisdiction: ${rec.source.jurisdiction} | Verified: ${rec.source.lastVerifiedDate} | URL: ${rec.source.url}`
      );
    }
  }

  if (caveatCitations.length > 0) {
    lines.push('');
    lines.push('7. STALE, CONFLICTING, UNCERTAIN, OR UNAVAILABLE REFERENCES (CONFIRM DIRECTLY BEFORE RELYING)');
    for (const rec of caveatCitations) {
      lines.push(
        `- [${rec.id}] (${rec.verificationStatus}${rec.freshness?.isStale ? ', stale' : ''}) ${rec.title} — ${rec.source.url || 'No verified URL'} | Caveat: ${rec.limitationNotice}`
      );
    }
  }

  return lines.join('\n');
}

export function validateCorrectionPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Correction request must be a JSON object.' };
  }
  const submissionKind = payload.submissionKind || 'source_correction';
  if (!SUBMISSION_KINDS.includes(submissionKind)) {
    return { valid: false, error: 'Invalid submissionKind.' };
  }
  const appealTarget = payload.appealTarget || 'authority_mapping';
  if (!DISPUTE_TARGETS.includes(appealTarget)) {
    return { valid: false, error: 'Invalid appealTarget.' };
  }
  const reason = payload.reason || '';
  if (!CORRECTION_REASONS.includes(reason)) {
    return { valid: false, error: 'Invalid correction reason.' };
  }

  const recordId =
    typeof payload.recordId === 'string' && payload.recordId.trim()
      ? payload.recordId.trim()
      : 'CASE-CLASSIFICATION';
  if (
    recordId !== 'CASE-CLASSIFICATION' &&
    !VENDOR_DISPUTE_SOURCE_CATALOG.some((r) => r.id === recordId)
  ) {
    return { valid: false, error: 'Unknown catalog recordId.' };
  }

  const note = sanitizePlainText(payload.note || '', { max: 800, multiline: true });
  if (note.length < 10) {
    return { valid: false, error: 'Provide a factual non-PII note (at least 10 characters).' };
  }

  const piiCheck = scanForSensitiveInput(note);
  if (piiCheck.hasSensitiveData) {
    return {
      valid: false,
      error: `Remove personal or sensitive details before submitting (${piiCheck.findings.map((f) => f.label).join(', ')}).`,
    };
  }

  let suggestedUrl = null;
  if (payload.suggestedUrl !== undefined && payload.suggestedUrl !== null && String(payload.suggestedUrl).trim()) {
    const safe = safeHttpUrl(String(payload.suggestedUrl).trim());
    if (!safe || !safe.startsWith('https://')) {
      return { valid: false, error: 'suggestedUrl must be a valid https:// official URL.' };
    }
    suggestedUrl = safe;
  }

  return {
    valid: true,
    sanitized: {
      submissionKind,
      appealTarget,
      recordId,
      reason,
      note,
      suggestedUrl,
    },
  };
}

const ACTION_TARGET_STATUS = Object.freeze({
  approve: 'verified',
  reject: 'unverified',
  revise: 'uncertain',
  retire: 'retired',
  reopen: 'unverified',
});

export function validateReviewTransition(currentReview, payload, timestampIso) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Review payload must be a JSON object.' };
  }
  const action = payload.action;
  if (!REVIEW_ACTIONS.includes(action)) {
    return { valid: false, error: 'Unsupported review action. Expected approve, reject, revise, retire, or reopen.' };
  }
  const reason = sanitizePlainText(payload.reason || '', { max: 400, multiline: false });
  if (reason.length < 5) {
    return { valid: false, error: 'Provide an auditable review reason (5–400 characters).' };
  }
  const piiCheck = scanForSensitiveInput(reason);
  if (piiCheck.hasSensitiveData) {
    return { valid: false, error: 'Review reasons must not contain personal data or credentials.' };
  }

  const currentRev = currentReview?.revision ?? 0;
  if (
    payload.expectedRevision !== undefined &&
    payload.expectedRevision !== currentRev
  ) {
    return {
      valid: false,
      conflict: true,
      error: `Revision conflict: expected revision ${payload.expectedRevision}, current revision is ${currentRev}.`,
    };
  }

  let correctedUrl = currentReview?.correctedUrl;
  if (payload.correctedUrl !== undefined) {
    if (payload.correctedUrl === null || String(payload.correctedUrl).trim() === '') {
      correctedUrl = null;
    } else {
      const safe = safeHttpUrl(String(payload.correctedUrl).trim());
      if (!safe || !safe.startsWith('https://')) {
        return { valid: false, error: 'correctedUrl must be a valid https:// URL or empty.' };
      }
      correctedUrl = safe;
    }
  }

  let correctedLastVerifiedDate = currentReview?.correctedLastVerifiedDate ?? null;
  if (payload.correctedLastVerifiedDate !== undefined && String(payload.correctedLastVerifiedDate).trim()) {
    const trimmedDate = String(payload.correctedLastVerifiedDate).trim();
    if (!isValidIsoDate(trimmedDate)) {
      return { valid: false, error: 'correctedLastVerifiedDate must be YYYY-MM-DD.' };
    }
    correctedLastVerifiedDate = trimmedDate;
  } else if (action === 'approve' && !correctedLastVerifiedDate) {
    correctedLastVerifiedDate = String(timestampIso || new Date().toISOString()).slice(0, 10);
  }

  let correctedRequirement = currentReview?.correctedRequirement || null;
  if (payload.correctedRequirement !== undefined && String(payload.correctedRequirement).trim()) {
    const cleanReq = sanitizePlainText(payload.correctedRequirement, { max: 1200, multiline: true });
    if (scanForSensitiveInput(cleanReq).hasSensitiveData) {
      return { valid: false, error: 'Requirement text must not include personal identifiers.' };
    }
    correctedRequirement = cleanReq;
  }

  const nextStatus = ACTION_TARGET_STATUS[action];
  const nextRevision = currentRev + 1;

  return {
    valid: true,
    nextOverlay: {
      statusOverride: nextStatus,
      revision: nextRevision,
      correctedUrl,
      correctedRequirement,
      correctedLastVerifiedDate,
      recordVersion: (currentReview?.recordVersion || 1) + (action === 'revise' ? 1 : 0),
      lastAction: action,
      lastReviewedAt: timestampIso,
      lastReason: reason,
      pendingFlag: action === 'revise' || action === 'reopen',
    },
  };
}

export function validateCorrectionResolution(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Resolution payload must be an object.' };
  }
  const receiptCode = String(payload.receiptCode || '').trim();
  if (!/^SVD-COR-[A-F0-9]{4}-[A-F0-9]{4}$/.test(receiptCode)) {
    return { valid: false, error: 'Invalid correction receipt code.' };
  }
  const resolution = payload.resolution;
  if (!CORRECTION_RESOLUTIONS.includes(resolution)) {
    return { valid: false, error: 'Invalid resolution status.' };
  }
  const resolutionReason = sanitizePlainText(payload.resolutionReason || '', {
    max: 400,
    multiline: false,
  });
  if (resolutionReason.length < 5) {
    return { valid: false, error: 'Provide a resolution reason (at least 5 characters).' };
  }
  if (scanForSensitiveInput(resolutionReason).hasSensitiveData) {
    return { valid: false, error: 'Resolution reason must not contain personal data.' };
  }
  return {
    valid: true,
    sanitized: { receiptCode, resolution, resolutionReason },
  };
}

export function computeVendorRecordDiff(before = {}, after = {}) {
  const fields = [
    'statusOverride',
    'correctedUrl',
    'correctedRequirement',
    'correctedLastVerifiedDate',
    'recordVersion',
    'pendingFlag',
  ];
  const changes = [];
  for (const field of fields) {
    const prev = before?.[field] ?? null;
    const next = after?.[field] ?? null;
    if (prev !== next) {
      changes.push({ field, before: prev, after: next });
    }
  }
  return changes;
}

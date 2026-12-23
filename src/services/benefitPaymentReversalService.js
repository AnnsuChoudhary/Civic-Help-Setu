/**
 * @file benefitPaymentReversalService.js
 * @description Core domain engine for the Government Benefit Payment Reversal and
 * Failed Credit Reconciliation Assistant (#4352).
 *
 * Capabilities:
 * - Cross-scheme evidence checklist matching & transparent ordering
 * - Multi-level authority routing (Central, State, District, Municipal, Institutional)
 * - Primary source freshness, conflict, uncertainty, missing-field & binding-nature checks
 * - Strict PII & banking-credential rejection + external minimization
 * - Duplicate ingestion / repeated submission prevention via stable fingerprints
 * - Safe file upload validation & metadata stripping via attachmentSafeUploadService
 * - Source-review queue (approval, correction, rejection, retirement, appeal) + audit log
 * - Editable structured summary with mandatory user review gate & registration-free export
 * - Schema migration (v0 -> v1) and safe rollback
 */

import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_CHECKLIST_ITEMS,
  FAILURE_MODES,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SCHEME_CATEGORIES,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
} from '../data/benefitPaymentReversalData.js';
import { createAttachmentBatch, DEFAULT_POLICY } from './attachmentSafeUploadService.js';
import { requirePermission } from './accessControl.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_CHECKLIST_ITEMS,
  FAILURE_MODES,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SCHEME_CATEGORIES,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
};

const ISO_DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SHORTENER_HOST_RE = /^(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd|ow\.ly)$/i;
const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const OFFICIAL_HOST_SUFFIXES = Object.freeze([
  '.gov.in',
  '.nic.in',
  '.npci.org.in',
  '.rbi.org.in',
  '.uidai.gov.in',
  '.ac.in',
  '.edu.in',
]);

const VALID_AUTHORITY_LEVELS = new Set(AUTHORITY_LEVELS.map((l) => l.id));
const VALID_FAILURE_MODES = new Set(FAILURE_MODES.map((m) => m.id));
const VALID_SCHEME_CATEGORIES = new Set(SCHEME_CATEGORIES.map((s) => s.id));
const VALID_REVIEW_STATES = new Set(Object.values(SOURCE_REVIEW_STATES));
const VALID_BINDING_NATURES = new Set(Object.values(BINDING_NATURE));

const ALLOWED_REVIEWER_ROLES = new Set(['admin', 'reviewer', 'approver']);

const PII_PATTERNS = [
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // 12-digit Aadhaar
  /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN
  /\b\d{9,18}\b/, // Full bank account number (9-18 digits)
  /(?<![\d])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/, // Indian mobile number
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // Email
  /\b(?:otp|password|passcode|mpin|atm\s*pin|pin|cvv|biometric|fingerprint|iris)\b\s*[:=#-]?\s*\S+/i,
  /\beyJ[A-Za-z0-9_-]{6,}(?:\.[A-Za-z0-9_-]+){0,2}/, // JWT
];

const FORBIDDEN_KEY_RE = /^(?:aadhaar\w*|aadhar\w*|pan\w*|full_?account\w*|account_?number|bank_?account\w*|phone|mobile|email|e_?mail|otp|password|passcode|pin|mpin|cvv|biometric\w*)$/i;

/**
 * Checks recursively whether text or structured input contains prohibited PII or banking secrets.
 */
export function hasForbiddenReversalPII(payload) {
  if (payload === null || payload === undefined) return false;
  if (typeof payload === 'string') {
    return PII_PATTERNS.some((re) => re.test(payload));
  }
  if (Array.isArray(payload)) {
    return payload.some((item) => hasForbiddenReversalPII(item));
  }
  if (typeof payload === 'object') {
    return Object.entries(payload).some(([key, val]) => {
      if (FORBIDDEN_KEY_RE.test(key) && val !== null && val !== undefined && String(val).trim() !== '') {
        return true;
      }
      return hasForbiddenReversalPII(val);
    });
  }
  return false;
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DAY_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Computes day difference (toDate - fromDate) in whole UTC days.
 */
export function daysBetweenIsoDates(fromDate, toDate = DEFAULT_REFERENCE_DATE) {
  if (!isValidIsoDate(fromDate) || !isValidIsoDate(toDate)) return null;
  const fromMs = Date.parse(`${fromDate}T00:00:00.000Z`);
  const toMs = Date.parse(`${toDate}T00:00:00.000Z`);
  return Math.floor((toMs - fromMs) / (24 * 60 * 60 * 1000));
}

/**
 * Validates an official government/regulator URL.
 */
export function validateOfficialUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, reason: 'URL is required.', isOfficialDomain: false, normalizedUrl: '' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'URL format is invalid.', isOfficialDomain: false, normalizedUrl: '' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Official source URLs must use https://.', isOfficialDomain: false, normalizedUrl: '' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || IPV4_RE.test(host) || SHORTENER_HOST_RE.test(host)) {
    return { valid: false, reason: 'Shorteners, IP hosts, and localhost URLs are not permitted.', isOfficialDomain: false, normalizedUrl: '' };
  }
  const isOfficialDomain = OFFICIAL_HOST_SUFFIXES.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
  );
  if (!isOfficialDomain) {
    return {
      valid: false,
      reason: 'Domain is not a recognised government or regulator host (.gov.in, .nic.in, npci.org.in, rbi.org.in, uidai.gov.in).',
      isOfficialDomain: false,
      normalizedUrl: parsed.toString(),
    };
  }
  return { valid: true, reason: '', isOfficialDomain: true, normalizedUrl: parsed.toString() };
}

/**
 * Validates authority level and optional authority ID mapping.
 */
export function validateAuthorityMapping(authorityLevel, authorityId = '') {
  if (!VALID_AUTHORITY_LEVELS.has(authorityLevel)) {
    return { valid: false, reason: `Unknown authority level "${authorityLevel}".` };
  }
  if (authorityId) {
    const auth = RESPONSIBLE_AUTHORITIES.find((a) => a.id === authorityId);
    if (!auth) {
      return { valid: false, reason: `Unknown authority ID "${authorityId}".` };
    }
    if (auth.level !== authorityLevel) {
      return {
        valid: false,
        reason: `Authority "${auth.id}" belongs to level "${auth.level}", not "${authorityLevel}".`,
      };
    }
  }
  return { valid: true, reason: '' };
}

/**
 * Validates a primary/submitted source record.
 */
export function validateSourceRecord(source) {
  const errors = [];
  const missingFields = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'], missingFields: ['record'] };
  }

  const requiredStrings = ['id', 'sourceName', 'authority', 'authorityLevel', 'jurisdiction', 'url', 'lastCheckedAt'];
  for (const field of requiredStrings) {
    if (typeof source[field] !== 'string' || !source[field].trim()) {
      missingFields.push(field);
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (source.authorityLevel && !VALID_AUTHORITY_LEVELS.has(source.authorityLevel)) {
    errors.push(`Invalid authorityLevel: ${source.authorityLevel}`);
  }
  if (source.bindingNature && !VALID_BINDING_NATURES.has(source.bindingNature)) {
    errors.push(`Invalid bindingNature: ${source.bindingNature}`);
  }
  if (source.verificationStatus && !VALID_REVIEW_STATES.has(source.verificationStatus)) {
    errors.push(`Invalid verificationStatus: ${source.verificationStatus}`);
  }

  if (source.url) {
    const urlCheck = validateOfficialUrl(source.url);
    if (!urlCheck.valid) errors.push(urlCheck.reason);
  }

  if (source.issueDate !== null && source.issueDate !== undefined && source.issueDate !== '') {
    if (!isValidIsoDate(source.issueDate)) {
      errors.push('issueDate must be a valid YYYY-MM-DD date or null.');
    }
  } else {
    missingFields.push('issueDate');
  }

  if (source.lastCheckedAt && !isValidIsoDate(source.lastCheckedAt)) {
    errors.push('lastCheckedAt must be a valid YYYY-MM-DD date.');
  }

  if (
    isValidIsoDate(source.issueDate) &&
    isValidIsoDate(source.lastCheckedAt) &&
    source.issueDate > source.lastCheckedAt
  ) {
    errors.push('issueDate cannot be later than lastCheckedAt.');
  }

  if (
    typeof source.reviewIntervalDays !== 'number' ||
    !Number.isFinite(source.reviewIntervalDays) ||
    source.reviewIntervalDays < 1 ||
    source.reviewIntervalDays > 365
  ) {
    errors.push('reviewIntervalDays must be a number between 1 and 365.');
  }

  return {
    valid: errors.length === 0,
    errors,
    missingFields: Array.from(new Set(missingFields)),
  };
}

/**
 * Computes source freshness, uncertainty, conflict, and missing-field flags.
 */
export function evaluateSourceFreshness(source, asOfDate = DEFAULT_REFERENCE_DATE) {
  const ageDays = daysBetweenIsoDates(source?.lastCheckedAt, asOfDate);
  const reviewIntervalDays = Number(source?.reviewIntervalDays) || 60;
  const isStale = ageDays === null ? true : ageDays > reviewIntervalDays;
  const dueInDays = ageDays === null ? -1 : reviewIntervalDays - ageDays;
  const isAwaitingVerification =
    source?.verificationStatus === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION ||
    source?.verificationStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION;
  const isRetiredOrRejected =
    source?.verificationStatus === SOURCE_REVIEW_STATES.RETIRED ||
    source?.verificationStatus === SOURCE_REVIEW_STATES.REJECTED;
  const hasMissingFields =
    (Array.isArray(source?.missingFields) && source.missingFields.length > 0) ||
    !source?.issueDate ||
    !source?.url;
  const hasConflicts = Boolean(source?.conflictNote && String(source.conflictNote).trim());
  const hasUncertainty = Boolean(source?.uncertaintyNote && String(source.uncertaintyNote).trim());

  const warnings = [];
  if (isStale) warnings.push(`Stale verification (${ageDays ?? 'unknown'} days old; review every ${reviewIntervalDays} days).`);
  if (isAwaitingVerification) warnings.push(`Status is "${source.verificationStatus}"; confirm directly on the official portal.`);
  if (isRetiredOrRejected) warnings.push(`Source is "${source.verificationStatus}" and should not be relied upon.`);
  if (hasConflicts) warnings.push(`Conflicting guidance noted: ${source.conflictNote}`);
  if (hasMissingFields) warnings.push(`Incomplete source metadata: ${(source.missingFields || []).join(', ') || 'missing issue date or URL'}.`);
  if (hasUncertainty) warnings.push(`Uncertainty: ${source.uncertaintyNote}`);

  return {
    sourceId: source?.id || '',
    ageDays,
    reviewIntervalDays,
    dueInDays,
    isStale,
    isAwaitingVerification,
    isRetiredOrRejected,
    hasMissingFields,
    hasConflicts,
    hasUncertainty,
    needsCautionBanner: isStale || isAwaitingVerification || isRetiredOrRejected || hasConflicts || hasMissingFields,
    warnings,
  };
}

/**
 * Deterministic stable hash / fingerprint for duplicate detection & stable IDs.
 */
export function computeRecordFingerprint(parts = []) {
  const canonical = JSON.stringify(
    (Array.isArray(parts) ? parts : [parts]).map((p) =>
      typeof p === 'string' ? p.trim().toLowerCase().replace(/\s+/g, ' ') : p
    )
  );
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i += 1) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function computeStableId(prefix, parts) {
  return `${prefix}-${computeRecordFingerprint(parts)}`;
}

/**
 * Validates and normalizes citizen case intake inputs (zero sensitive PII allowed).
 */
export function validateReversalIntake(input = {}, asOfDate = DEFAULT_REFERENCE_DATE) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Intake must be an object.'], normalized: null };
  }

  if (hasForbiddenReversalPII(input)) {
    return {
      ok: false,
      errors: [
        'Privacy guardrail: Never enter full bank account numbers, 12-digit Aadhaar, PAN, mobile numbers, emails, OTPs, PINs, or passwords.',
      ],
      normalized: null,
    };
  }

  const schemeCategory = input.schemeCategory || 'all_dbt';
  if (!VALID_SCHEME_CATEGORIES.has(schemeCategory)) {
    errors.push('Select a valid scheme category.');
  }

  const failureMode = input.failureMode || 'aadhaar_mapper_inactive';
  if (!VALID_FAILURE_MODES.has(failureMode)) {
    errors.push('Select a valid payment failure or reversal mode.');
  }

  const jurisdiction = sanitizePlainText(String(input.jurisdiction || 'All India')).trim() || 'All India';
  const failureDate = String(input.failureDate || '').trim();
  if (failureDate) {
    if (!isValidIsoDate(failureDate)) {
      errors.push('Payment / sanction date must be a real YYYY-MM-DD date.');
    } else if (failureDate < '2014-01-01' || failureDate > asOfDate) {
      errors.push(`Payment / sanction date must be between 2014-01-01 and ${asOfDate}.`);
    }
  }

  const maskedAccountSuffix = String(input.maskedAccountSuffix || '').trim();
  if (maskedAccountSuffix && !/^(?:[Xx*•]{0,8}\d{4}|\d{4})$/.test(maskedAccountSuffix)) {
    errors.push('Account reference must contain only the last 4 digits (e.g. ••••1234).');
  }

  const maskedReference = minimizeForExternal(sanitizePlainText(String(input.maskedReference || '').trim()).slice(0, 64));
  const schemeNameNote = minimizeForExternal(sanitizePlainText(String(input.schemeNameNote || '').trim()).slice(0, 120));

  if (errors.length > 0) {
    return { ok: false, errors, normalized: null };
  }

  const cleanSuffix = maskedAccountSuffix ? `••••${maskedAccountSuffix.slice(-4)}` : '';
  return {
    ok: true,
    errors: [],
    normalized: {
      schemeCategory,
      failureMode,
      jurisdiction,
      failureDate,
      maskedAccountSuffix: cleanSuffix,
      maskedReference,
      schemeNameNote,
    },
  };
}

/**
 * Default filter state for one-step reset.
 */
export function createDefaultFilters() {
  return {
    query: '',
    failureMode: 'all',
    schemeCategory: 'all_dbt',
    authorityLevel: 'all',
    jurisdiction: 'all',
    bindingNature: 'all',
    verificationStatus: 'all',
    onlyFresh: false,
    dateFrom: '',
    dateTo: '',
    sortBy: 'relevance',
  };
}

const BINDING_RANK = Object.freeze({
  [BINDING_NATURE.BINDING_REQUIREMENT]: 3,
  [BINDING_NATURE.EXPLANATORY_NOTE]: 2,
  [BINDING_NATURE.UNVERIFIED_SUBMISSION]: 1,
});

/**
 * Searches, filters, and sorts checklist items + linked sources transparently.
 * Returns matching explanations and never makes unsupported eligibility/payout claims.
 */
export function searchAndFilterReversalItems(
  filters = {},
  {
    checklistItems = EVIDENCE_CHECKLIST_ITEMS,
    sources = OFFICIAL_SOURCES,
    authorities = RESPONSIBLE_AUTHORITIES,
    asOfDate = DEFAULT_REFERENCE_DATE,
  } = {}
) {
  const f = { ...createDefaultFilters(), ...filters };
  const query = String(f.query || '').trim().toLowerCase();
  const sourceMap = new Map(sources.map((s) => [s.id, s]));

  const evaluated = [];
  for (const item of checklistItems) {
    const linkedSources = (item.sourceIds || []).map((id) => sourceMap.get(id)).filter(Boolean);
    const freshnessList = linkedSources.map((s) => ({
      source: s,
      freshness: evaluateSourceFreshness(s, asOfDate),
    }));

    // Multi-filter matching
    if (f.failureMode !== 'all' && !item.failureModes.includes(f.failureMode)) continue;
    if (f.schemeCategory !== 'all_dbt' && !item.schemeCategories.includes(f.schemeCategory) && !item.schemeCategories.includes('all_dbt')) continue;
    if (f.authorityLevel !== 'all' && item.authorityLevel !== f.authorityLevel) continue;
    if (f.bindingNature !== 'all' && item.bindingNature !== f.bindingNature) continue;
    if (
      f.jurisdiction !== 'all' &&
      !item.jurisdictions.includes(f.jurisdiction) &&
      !item.jurisdictions.includes('All India')
    ) {
      continue;
    }
    if (
      f.verificationStatus !== 'all' &&
      !linkedSources.some((s) => s.verificationStatus === f.verificationStatus)
    ) {
      continue;
    }
    if (f.onlyFresh && freshnessList.every((entry) => entry.freshness.isStale)) continue;

    if (f.dateFrom && isValidIsoDate(f.dateFrom)) {
      const hasOnOrAfter = linkedSources.some((s) => s.lastCheckedAt && s.lastCheckedAt >= f.dateFrom);
      if (!hasOnOrAfter) continue;
    }
    if (f.dateTo && isValidIsoDate(f.dateTo)) {
      const hasOnOrBefore = linkedSources.some((s) => s.lastCheckedAt && s.lastCheckedAt <= f.dateTo);
      if (!hasOnOrBefore) continue;
    }

    const matchedCriteria = [];
    let relevanceScore = BINDING_RANK[item.bindingNature] || 1;
    if (f.failureMode !== 'all') {
      matchedCriteria.push(`Matches failure mode "${f.failureMode}"`);
      relevanceScore += 4;
    }
    if (f.jurisdiction !== 'all' && item.jurisdictions.includes(f.jurisdiction)) {
      matchedCriteria.push(`Specific to jurisdiction "${f.jurisdiction}"`);
      relevanceScore += 3;
    } else if (f.jurisdiction !== 'all') {
      matchedCriteria.push('Applies All-India cross-jurisdiction');
      relevanceScore += 1;
    }
    if (item.requiredForOfficialEscalation) {
      matchedCriteria.push('Required for formal escalation');
      relevanceScore += 2;
    }

    if (query) {
      const haystack = [
        item.title,
        item.plainTitle,
        item.acceptedEvidenceNote,
        item.authorityLevel,
        ...linkedSources.map((s) => `${s.sourceName} ${s.authority} ${s.jurisdiction}`),
      ]
        .join(' ')
        .toLowerCase();

      const terms = query.split(/\s+/).filter(Boolean);
      const matchedTerms = terms.filter((t) => haystack.includes(t));
      if (matchedTerms.length === 0) continue;
      matchedCriteria.push(`Keyword match: ${matchedTerms.join(', ')}`);
      relevanceScore += matchedTerms.length * 3;
    }

    const latestChecked = linkedSources
      .map((s) => s.lastCheckedAt || '')
      .sort()
      .reverse()[0] || '';

    const hasCaution = freshnessList.some((e) => e.freshness.needsCautionBanner);
    if (!hasCaution) relevanceScore += 1;

    evaluated.push({
      item,
      linkedSources,
      freshnessList,
      hasCaution,
      latestChecked,
      relevanceScore,
      matchedCriteria,
      orderingReason:
        f.sortBy === 'newest_verified'
          ? `Sorted by latest source check (${latestChecked || 'unknown'})`
          : f.sortBy === 'binding_first'
            ? `Sorted by binding status (${item.bindingNature}) then escalation necessity`
            : f.sortBy === 'title_asc'
              ? 'Sorted alphabetically by checklist title'
              : `Relevance score ${relevanceScore} (${matchedCriteria.join('; ') || 'default catalog order'})`,
    });
  }

  evaluated.sort((a, b) => {
    if (f.sortBy === 'newest_verified') {
      return (b.latestChecked || '').localeCompare(a.latestChecked || '') || b.relevanceScore - a.relevanceScore;
    }
    if (f.sortBy === 'binding_first') {
      return (
        (BINDING_RANK[b.item.bindingNature] || 0) - (BINDING_RANK[a.item.bindingNature] || 0) ||
        Number(b.item.requiredForOfficialEscalation) - Number(a.item.requiredForOfficialEscalation) ||
        a.item.title.localeCompare(b.item.title)
      );
    }
    if (f.sortBy === 'title_asc') {
      return a.item.title.localeCompare(b.item.title);
    }
    return b.relevanceScore - a.relevanceScore || a.item.title.localeCompare(b.item.title);
  });

  const matchingAuthorities = authorities.filter((auth) => {
    if (f.authorityLevel !== 'all' && auth.level !== f.authorityLevel) return false;
    if (
      f.jurisdiction !== 'all' &&
      auth.jurisdiction !== f.jurisdiction &&
      !auth.jurisdiction.includes('All India') &&
      !auth.jurisdiction.includes('All States') &&
      !auth.jurisdiction.includes(f.jurisdiction)
    ) {
      return false;
    }
    return true;
  });

  const staleSourceCount = evaluated.filter((e) =>
    e.freshnessList.some((fl) => fl.freshness.isStale)
  ).length;
  const awaitingVerificationCount = evaluated.filter((e) =>
    e.freshnessList.some((fl) => fl.freshness.isAwaitingVerification)
  ).length;
  const conflictCount = evaluated.filter((e) =>
    e.freshnessList.some((fl) => fl.freshness.hasConflicts)
  ).length;

  return {
    results: evaluated,
    authorities: matchingAuthorities,
    totalCount: evaluated.length,
    staleSourceCount,
    awaitingVerificationCount,
    conflictCount,
    orderingExplanation:
      f.sortBy === 'newest_verified'
        ? 'Items ordered by most recently verified official source date.'
        : f.sortBy === 'binding_first'
          ? 'Items ordered with binding statutory requirements ahead of explanatory notes and unverified submissions.'
          : f.sortBy === 'title_asc'
            ? 'Items ordered alphabetically A–Z.'
            : 'Items ordered deterministically by failure-mode match, jurisdiction specificity, binding status, and keyword overlap.',
  };
}

/**
 * Validates and cleans an uploaded evidence file using attachmentSafeUploadService.
 * Enforces explicit privacy disclosure acceptance before processing.
 */
export async function validateAndPrepareEvidenceFile({
  name,
  type,
  bytes,
  batch,
  disclosureAccepted = false,
  encoder,
  now,
} = {}) {
  if (!disclosureAccepted) {
    return {
      ok: false,
      error: {
        code: 'disclosure_required',
        message: 'Review and acknowledge the pre-upload storage, retention, and residual risk notice before checking files.',
        fix: 'Tick the privacy disclosure confirmation first.',
        retryable: false,
      },
      disclosure: UPLOAD_PRIVACY_DISCLOSURE,
    };
  }

  const targetBatch = batch || createAttachmentBatch({ policy: DEFAULT_POLICY, encoder, now });
  const result = await targetBatch.add({ name, type, bytes });
  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      disclosure: UPLOAD_PRIVACY_DISCLOSURE,
    };
  }

  return {
    ok: true,
    attachment: result.attachment,
    disclosure: UPLOAD_PRIVACY_DISCLOSURE,
    residualRisks: UPLOAD_PRIVACY_DISCLOSURE.residualRisks,
  };
}

/**
 * Projects sources into public-safe views:
 * strips private/submitter identifiers and excludes rejected/raw unverified allegations.
 */
export function projectPublicSources(sources = OFFICIAL_SOURCES, asOfDate = DEFAULT_REFERENCE_DATE) {
  return sources
    .filter((s) => s.verificationStatus !== SOURCE_REVIEW_STATES.REJECTED)
    .map((s) => {
      const freshness = evaluateSourceFreshness(s, asOfDate);
      return {
        id: s.id,
        schemaVersion: s.schemaVersion || SOURCE_SCHEMA_VERSION,
        sourceName: s.sourceName,
        authority: s.authority,
        authorityLevel: s.authorityLevel,
        jurisdiction: s.jurisdiction,
        schemeScope: s.schemeScope || 'Cross-Scheme DBT',
        url: s.url,
        issueDate: s.issueDate ?? null,
        lastCheckedAt: s.lastCheckedAt,
        reviewIntervalDays: s.reviewIntervalDays,
        bindingNature: s.bindingNature,
        verificationStatus: s.verificationStatus,
        missingFields: Array.isArray(s.missingFields) ? [...s.missingFields] : [],
        uncertaintyNote: s.uncertaintyNote || '',
        conflictNote: s.conflictNote || '',
        authoritativeWording: s.authoritativeWording || '',
        plainSummary: s.plainSummary || '',
        freshness,
      };
    });
}

/**
 * Creates a source-review queue & append-only audit engine with role-based moderation,
 * duplicate prevention, correction/appeal pathways, and public sanitization.
 */
export function createSourceGovernanceEngine({
  initialSources = OFFICIAL_SOURCES,
  initialSubmissions = [],
  initialAuditLog = [],
  now = () => new Date().toISOString(),
  enforceAccessControl = false,
} = {}) {
  const sources = initialSources.map((s) => ({ ...s }));
  const submissions = initialSubmissions.map((s) => ({ ...s }));
  const auditLog = initialAuditLog.map((a) => ({ ...a }));

  function appendAudit({ actorId, actorRole, action, targetId, targetKind, previousState, nextState, reason }) {
    const prevHash = auditLog.length > 0 ? auditLog[auditLog.length - 1].entryHash : 'genesis';
    const timestamp = now();
    const entryBase = {
      id: `aud-${auditLog.length + 1}-${computeRecordFingerprint([timestamp, targetId, action])}`,
      timestamp,
      actorRef: minimizeForExternal(String(actorId || 'anonymous')),
      actorRole: String(actorRole || 'citizen'),
      action,
      targetId,
      targetKind,
      previousState,
      nextState,
      reason: minimizeForExternal(sanitizePlainText(String(reason || ''))),
      prevHash,
    };
    const entryHash = computeRecordFingerprint([
      prevHash,
      entryBase.timestamp,
      entryBase.actorRef,
      entryBase.action,
      entryBase.targetId,
      entryBase.nextState,
    ]);
    const entry = { ...entryBase, entryHash };
    auditLog.push(entry);
    return entry;
  }

  function assertReviewer(actor, action = 'benefitReversal.review') {
    if (enforceAccessControl) {
      requirePermission(action, actor);
    }
    const role = String(actor?.role || '').toLowerCase();
    if (!actor || !ALLOWED_REVIEWER_ROLES.has(role)) {
      const err = new Error('Reviewer or admin authorization is required for source moderation.');
      err.code = 'FORBIDDEN';
      throw err;
    }
  }

  function ingestSource(actor, rawSource) {
    assertReviewer(actor, 'benefitReversal.review');
    if (hasForbiddenReversalPII(rawSource)) {
      const err = new Error('Source records must not contain personal data or credentials.');
      err.code = 'PII_REJECTED';
      throw err;
    }
    const validation = validateSourceRecord(rawSource);
    if (!validation.valid) {
      const err = new Error(`Invalid source record: ${validation.errors.join(' ')}`);
      err.code = 'VALIDATION_ERROR';
      err.details = validation.errors;
      throw err;
    }

    const fingerprint = computeRecordFingerprint([
      rawSource.url,
      rawSource.authority,
      rawSource.jurisdiction,
      rawSource.sourceName,
    ]);

    const duplicate = sources.find(
      (s) =>
        s.id === rawSource.id ||
        computeRecordFingerprint([s.url, s.authority, s.jurisdiction, s.sourceName]) === fingerprint
    );
    if (duplicate) {
      const err = new Error(`Duplicate source rejected (matches "${duplicate.id}").`);
      err.code = 'DUPLICATE_SOURCE';
      throw err;
    }

    const record = {
      ...rawSource,
      schemaVersion: rawSource.schemaVersion || SOURCE_SCHEMA_VERSION,
      verificationStatus: rawSource.verificationStatus || SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      missingFields: validation.missingFields,
      fingerprint,
    };
    sources.push(record);
    const auditEntry = appendAudit({
      actorId: actor.id || actor.ref || 'reviewer',
      actorRole: actor.role,
      action: 'source_ingested',
      targetId: record.id,
      targetKind: 'source',
      previousState: null,
      nextState: record.verificationStatus,
      reason: 'Source record ingested into review queue',
    });
    return { source: record, auditEntry };
  }

  function submitFlagOrCorrection(submission = {}, actor = { id: 'public-visitor', role: 'citizen' }) {
    if (hasForbiddenReversalPII(submission)) {
      const err = new Error('Personal data or banking credentials are not permitted in source reports.');
      err.code = 'PII_REJECTED';
      throw err;
    }

    const sourceId = String(submission.sourceId || '').trim();
    const reportedIssue = minimizeForExternal(sanitizePlainText(String(submission.reportedIssue || '').trim()));
    const proposedCorrection = minimizeForExternal(sanitizePlainText(String(submission.proposedCorrection || '').trim()));
    const submissionType = submission.submissionType || 'stale_or_conflict_flag';
    const jurisdiction = sanitizePlainText(String(submission.jurisdiction || 'All India').trim());
    const sourceUrl = String(submission.sourceUrl || '').trim();

    if (!reportedIssue || reportedIssue.length < 10) {
      const err = new Error('Describe the source issue in at least 10 characters without personal identifiers.');
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    if (sourceUrl) {
      const urlCheck = validateOfficialUrl(sourceUrl);
      if (!urlCheck.valid) {
        const err = new Error(urlCheck.reason);
        err.code = 'INVALID_URL';
        throw err;
      }
    }

    const fingerprint = computeRecordFingerprint([sourceId, submissionType, jurisdiction, reportedIssue]);
    const duplicate = submissions.find((s) => s.fingerprint === fingerprint);
    if (duplicate) {
      const err = new Error('An identical source report or correction has already been recorded.');
      err.code = 'DUPLICATE_SUBMISSION';
      throw err;
    }

    const entry = {
      id: computeStableId('sub', [sourceId, fingerprint]),
      sourceId: sourceId || null,
      submissionType,
      jurisdiction,
      reportedIssue,
      proposedCorrection,
      sourceUrl,
      observedDate: isValidIsoDate(submission.observedDate) ? submission.observedDate : now().slice(0, 10),
      bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
      reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      submittedByRef: minimizeForExternal(String(actor?.ref || actor?.id || 'public-visitor')),
      fingerprint,
      createdAt: now(),
      moderationReason: '',
    };
    submissions.push(entry);

    const auditEntry = appendAudit({
      actorId: entry.submittedByRef,
      actorRole: actor?.role || 'citizen',
      action: 'submission_created',
      targetId: entry.id,
      targetKind: 'submission',
      previousState: null,
      nextState: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      reason: `${submissionType} submitted for moderation`,
    });
    return { submission: entry, auditEntry };
  }

  function moderateItem(actor, { targetKind = 'source', targetId, decision, reason = '', correctedFields = {} }) {
    assertReviewer(actor, 'benefitReversal.review');
    if (!VALID_REVIEW_STATES.has(decision) || decision === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION) {
      const err = new Error('Decision must be approved, needs_correction, rejected, or retired.');
      err.code = 'INVALID_DECISION';
      throw err;
    }
    const cleanReason = minimizeForExternal(sanitizePlainText(String(reason || '').trim()));
    if (cleanReason.length < 5) {
      const err = new Error('A neutral moderation reason (at least 5 characters) is required.');
      err.code = 'REASON_REQUIRED';
      throw err;
    }
    if (hasForbiddenReversalPII(correctedFields)) {
      const err = new Error('Moderation updates cannot contain personal data.');
      err.code = 'PII_REJECTED';
      throw err;
    }

    if (targetKind === 'submission') {
      const sub = submissions.find((s) => s.id === targetId);
      if (!sub) {
        const err = new Error(`Submission "${targetId}" not found.`);
        err.code = 'NOT_FOUND';
        throw err;
      }
      const previousState = sub.reviewStatus;
      sub.reviewStatus = decision;
      sub.moderationReason = cleanReason;
      sub.moderatedAt = now();
      const auditEntry = appendAudit({
        actorId: actor.id || actor.ref,
        actorRole: actor.role,
        action: `submission_${decision}`,
        targetId: sub.id,
        targetKind: 'submission',
        previousState,
        nextState: decision,
        reason: cleanReason,
      });
      return { item: { ...sub }, auditEntry };
    }

    const src = sources.find((s) => s.id === targetId);
    if (!src) {
      const err = new Error(`Source "${targetId}" not found.`);
      err.code = 'NOT_FOUND';
      throw err;
    }

    const previousState = src.verificationStatus;
    if (correctedFields && typeof correctedFields === 'object') {
      if (correctedFields.url) {
        const urlCheck = validateOfficialUrl(correctedFields.url);
        if (!urlCheck.valid) {
          const err = new Error(urlCheck.reason);
          err.code = 'INVALID_URL';
          throw err;
        }
        src.url = urlCheck.normalizedUrl;
      }
      if (correctedFields.lastCheckedAt && isValidIsoDate(correctedFields.lastCheckedAt)) {
        src.lastCheckedAt = correctedFields.lastCheckedAt;
      }
      if (correctedFields.issueDate && isValidIsoDate(correctedFields.issueDate)) {
        src.issueDate = correctedFields.issueDate;
      }
      if (typeof correctedFields.conflictNote === 'string') {
        src.conflictNote = sanitizePlainText(correctedFields.conflictNote);
      }
      if (typeof correctedFields.uncertaintyNote === 'string') {
        src.uncertaintyNote = sanitizePlainText(correctedFields.uncertaintyNote);
      }
      if (Array.isArray(correctedFields.missingFields)) {
        src.missingFields = [...correctedFields.missingFields];
      }
    }
    src.verificationStatus = decision;
    if (decision === SOURCE_REVIEW_STATES.APPROVED && !correctedFields.lastCheckedAt) {
      src.lastCheckedAt = now().slice(0, 10);
    }

    const auditEntry = appendAudit({
      actorId: actor.id || actor.ref,
      actorRole: actor.role,
      action: `source_${decision}`,
      targetId: src.id,
      targetKind: 'source',
      previousState,
      nextState: decision,
      reason: cleanReason,
    });
    return { item: { ...src }, auditEntry };
  }

  function appealModeration(actor, { targetKind = 'submission', targetId, reason }) {
    const cleanReason = minimizeForExternal(sanitizePlainText(String(reason || '').trim()));
    if (cleanReason.length < 10) {
      const err = new Error('Appeal reason must be at least 10 characters.');
      err.code = 'REASON_REQUIRED';
      throw err;
    }
    const list = targetKind === 'submission' ? submissions : sources;
    const item = list.find((entry) => entry.id === targetId);
    if (!item) {
      const err = new Error(`${targetKind} "${targetId}" not found.`);
      err.code = 'NOT_FOUND';
      throw err;
    }
    const previousState = targetKind === 'submission' ? item.reviewStatus : item.verificationStatus;
    if (
      previousState !== SOURCE_REVIEW_STATES.REJECTED &&
      previousState !== SOURCE_REVIEW_STATES.NEEDS_CORRECTION
    ) {
      const err = new Error('Only rejected or needs_correction items can be appealed.');
      err.code = 'INVALID_STATE_TRANSITION';
      throw err;
    }

    if (targetKind === 'submission') {
      item.reviewStatus = SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
      item.appealReason = cleanReason;
    } else {
      item.verificationStatus = SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
      item.uncertaintyNote = `Appeal pending review: ${cleanReason}`;
    }

    const auditEntry = appendAudit({
      actorId: actor?.ref || actor?.id || 'citizen',
      actorRole: actor?.role || 'citizen',
      action: `${targetKind}_appealed`,
      targetId: item.id,
      targetKind,
      previousState,
      nextState: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      reason: cleanReason,
    });
    return { item: { ...item }, auditEntry };
  }

  function listQueue(actor) {
    assertReviewer(actor, 'benefitReversal.review');
    return {
      sources: sources.map((s) => ({ ...s })),
      submissions: submissions.map((s) => ({ ...s })),
    };
  }

  function getAuditLog(actor) {
    assertReviewer(actor, 'benefitReversal.audit');
    return auditLog.map((e) => ({ ...e }));
  }

  function getPublicView(asOfDate = DEFAULT_REFERENCE_DATE) {
    return {
      sources: projectPublicSources(sources, asOfDate),
      moderationSummary: {
        approvedCount: sources.filter((s) => s.verificationStatus === SOURCE_REVIEW_STATES.APPROVED).length,
        awaitingVerificationCount:
          sources.filter((s) => s.verificationStatus === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION).length +
          submissions.filter((s) => s.reviewStatus === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION).length,
        needsCorrectionCount: sources.filter((s) => s.verificationStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION).length,
        retiredCount: sources.filter((s) => s.verificationStatus === SOURCE_REVIEW_STATES.RETIRED).length,
      },
    };
  }

  return {
    ingestSource,
    submitFlagOrCorrection,
    moderateItem,
    appealModeration,
    listQueue,
    getAuditLog,
    getPublicView,
  };
}

/**
 * Generates an editable structured grievance/reconciliation summary with dates,
 * evidence references, official next steps, and embedded source citations.
 */
export function buildStructuredSummaryDraft({
  intake = {},
  checkedItemIds = [],
  attachments = [],
  checklistItems = EVIDENCE_CHECKLIST_ITEMS,
  sources = OFFICIAL_SOURCES,
  authorities = RESPONSIBLE_AUTHORITIES,
  asOfDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const mode = FAILURE_MODES.find((m) => m.id === intake.failureMode) || FAILURE_MODES[0];
  const scheme = SCHEME_CATEGORIES.find((s) => s.id === intake.schemeCategory) || SCHEME_CATEGORIES[0];
  const checkedSet = new Set(checkedItemIds);
  const checkedItems = checklistItems.filter((item) => checkedSet.has(item.id));
  const pendingBindingItems = checklistItems.filter(
    (item) =>
      !checkedSet.has(item.id) &&
      item.failureModes.includes(mode.id) &&
      item.bindingNature === BINDING_NATURE.BINDING_REQUIREMENT
  );

  const relevantSourceIds = new Set([
    ...mode.sourceIds,
    ...checkedItems.flatMap((c) => c.sourceIds || []),
  ]);
  const citedSources = sources.filter((s) => relevantSourceIds.has(s.id));
  const relevantAuthorities = authorities.filter((a) => mode.primaryAuthorityIds.includes(a.id));

  const citationsText = citedSources
    .map(
      (s) =>
        `- ${s.sourceName} (${s.authority}; Jurisdiction: ${s.jurisdiction}; Issue Date: ${s.issueDate || 'Unavailable'}; Last Checked: ${s.lastCheckedAt}; Status: ${s.verificationStatus}) — ${s.url}`
    )
    .join('\n');

  const lines = [
    `Subject: Request for Reconciliation / Re-issuance of Returned or Failed DBT Benefit Credit`,
    `Generated For Citizen Review On: ${asOfDate}`,
    `Scheme Category: ${scheme.label}${intake.schemeNameNote ? ` (${intake.schemeNameNote})` : ''}`,
    `Jurisdiction: ${intake.jurisdiction || 'All India'}`,
    `Observed Payment Issue: ${mode.label}`,
    `Payment / Sanction Date: ${intake.failureDate || 'Not specified — fill before submission'}`,
    `Masked Beneficiary / PFMS Reference: ${intake.maskedReference || 'Not provided'}`,
    `Masked Bank Account Suffix: ${intake.maskedAccountSuffix || 'Not provided'}`,
    '',
    'Prepared Evidence Checklist Items:',
    ...(checkedItems.length > 0
      ? checkedItems.map((c) => `- [x] ${c.title} (${c.bindingNature})`)
      : ['- [ ] No evidence items checked yet']),
    ...(pendingBindingItems.length > 0
      ? [
          '',
          'Remaining Binding Evidence Needed Before Escalation:',
          ...pendingBindingItems.map((p) => `- [ ] ${p.title}`),
        ]
      : []),
    ...(attachments.length > 0
      ? [
          '',
          'Locally Verified & Metadata-Stripped File References (Attach Manually on Official Portal):',
          ...attachments.map(
            (a) => `- ${a.displayName} (${a.mimeType}, ${a.finalBytes} bytes, SHA-256 prefix ${String(a.sha256 || '').slice(0, 12)})`
          ),
        ]
      : []),
    '',
    'Recommended Official Channels & Authorities:',
    ...relevantAuthorities.map((a) => `- [${a.level.toUpperCase()}] ${a.name} — Portal: ${a.portalUrl} | Grievance: ${a.grievanceUrl} | Helpline: ${a.helpline}`),
    '',
    'Official Sources & Verification Dates:',
    citationsText,
    '',
    `Notice: ${OFFICIAL_HANDOFF_NOTICE}`,
  ];

  return {
    text: lines.join('\n'),
    citedSources: projectPublicSources(citedSources, asOfDate),
    relevantAuthorities,
    checkedCount: checkedItems.length,
    pendingBindingCount: pendingBindingItems.length,
  };
}

/**
 * Enforces mandatory user review and zero-PII checks before copying/sharing generated text.
 */
export function prepareSummarySharePayload({ summaryText, reviewedByUser = false, citedSources = [] }) {
  if (!reviewedByUser) {
    return {
      ok: false,
      code: 'REVIEW_REQUIRED',
      error: 'Please review the generated text, confirm dates and masked references, and tick the review checkbox before copying or sharing.',
    };
  }
  const cleanText = sanitizePlainText(String(summaryText || '').trim());
  if (!cleanText) {
    return {
      ok: false,
      code: 'EMPTY_SUMMARY',
      error: 'Summary text cannot be empty.',
    };
  }
  if (hasForbiddenReversalPII(cleanText)) {
    return {
      ok: false,
      code: 'PII_DETECTED',
      error: 'Your edited summary appears to contain an unmasked phone number, email, PAN, Aadhaar, or full bank account number. Mask it before copying or sharing.',
    };
  }

  const hasCitations = cleanText.includes('Official Sources & Verification Dates:') || citedSources.length === 0;
  const citationFooter = hasCitations
    ? ''
    : `\n\nOfficial Sources & Verification Dates:\n${citedSources
        .map((s) => `- ${s.sourceName} (Last Checked: ${s.lastCheckedAt}) — ${s.url}`)
        .join('\n')}`;

  return {
    ok: true,
    text: `${cleanText}${citationFooter}`,
  };
}

/**
 * Exports checklist & evidence index without requiring sign-in/registration.
 * Preserves source citations, verification dates, and non-submission notices in all formats.
 */
export function exportChecklistBundle({
  format = 'markdown',
  intake = {},
  checkedItemIds = [],
  attachments = [],
  summaryText = '',
  asOfDate = DEFAULT_REFERENCE_DATE,
  sources = OFFICIAL_SOURCES,
  authorities = RESPONSIBLE_AUTHORITIES,
} = {}) {
  const summary = buildStructuredSummaryDraft({
    intake,
    checkedItemIds,
    attachments,
    sources,
    authorities,
    asOfDate,
  });

  const bodyText = summaryText && summaryText.trim() ? sanitizePlainText(summaryText.trim()) : summary.text;
  const citations = summary.citedSources;

  if (format === 'json') {
    return {
      mimeType: 'application/json',
      filename: `benefit-payment-reversal-checklist-${asOfDate}.json`,
      content: JSON.stringify(
        {
          schemaVersion: SCHEMA_VERSION,
          exportedAt: asOfDate,
          disclaimer: NO_GUARANTEE_DISCLAIMER,
          handoffNotice: OFFICIAL_HANDOFF_NOTICE,
          intake: {
            ...intake,
            maskedReference: minimizeForExternal(intake.maskedReference || ''),
          },
          checkedItemIds,
          attachments: attachments.map((a) => ({
            displayName: a.displayName,
            mimeType: a.mimeType,
            finalBytes: a.finalBytes,
            sha256: a.sha256,
            removed: a.metadata?.removed || a.removed || [],
          })),
          summaryText: bodyText,
          officialSources: citations.map((s) => ({
            id: s.id,
            sourceName: s.sourceName,
            authority: s.authority,
            authorityLevel: s.authorityLevel,
            jurisdiction: s.jurisdiction,
            url: s.url,
            issueDate: s.issueDate,
            lastCheckedAt: s.lastCheckedAt,
            bindingNature: s.bindingNature,
            verificationStatus: s.verificationStatus,
          })),
        },
        null,
        2
      ),
    };
  }

  if (format === 'print-html') {
    const escapedText = bodyText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const sourceRows = citations
      .map(
        (s) =>
          `<li><strong>${s.sourceName}</strong> — ${s.authority} (${s.jurisdiction}) | Issue Date: ${s.issueDate || 'Unavailable'} | Last Checked: ${s.lastCheckedAt} | <a href="${s.url}">${s.url}</a></li>`
      )
      .join('');
    return {
      mimeType: 'text/html',
      filename: `benefit-payment-reversal-checklist-${asOfDate}.html`,
      content: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Benefit Payment Reversal Checklist (${asOfDate})</title></head>
<body>
  <h1>Government Benefit Payment Reversal &amp; Failed Credit Evidence Index</h1>
  <p><strong>Export Date:</strong> ${asOfDate}</p>
  <p><strong>Disclaimer:</strong> ${NO_GUARANTEE_DISCLAIMER}</p>
  <pre style="white-space:pre-wrap;font-family:sans-serif">${escapedText}</pre>
  <h2>Official Sources &amp; Verification Dates</h2>
  <ul>${sourceRows}</ul>
</body>
</html>`,
    };
  }

  const mdCitations = citations
    .map(
      (s) =>
        `- **${s.sourceName}** (${s.authority}, ${s.jurisdiction}) — Issue: ${s.issueDate || 'Unavailable'}, Verified: ${s.lastCheckedAt}, Status: ${s.verificationStatus} — ${s.url}`
    )
    .join('\n');

  return {
    mimeType: 'text/markdown',
    filename: `benefit-payment-reversal-checklist-${asOfDate}.md`,
    content: [
      '# Government Benefit Payment Reversal & Failed Credit Evidence Index',
      '',
      `> ${NO_GUARANTEE_DISCLAIMER}`,
      '',
      '```text',
      bodyText,
      '```',
      '',
      '## Official Sources & Verification Dates',
      mdCitations,
      '',
      `_${OFFICIAL_HANDOFF_NOTICE}_`,
    ].join('\n'),
  };
}

/**
 * Migrates legacy v0 workspace state into versioned v1 schema while preserving
 * a reversible rollback snapshot.
 */
export function migrateBenefitReversalState(rawState) {
  if (!rawState || typeof rawState !== 'object') {
    return {
      schemaVersion: SCHEMA_VERSION,
      consentGranted: false,
      intake: {
        schemeCategory: 'all_dbt',
        failureMode: 'aadhaar_mapper_inactive',
        jurisdiction: 'All India',
        failureDate: '',
        maskedAccountSuffix: '',
        maskedReference: '',
        schemeNameNote: '',
      },
      checkedItemIds: [],
      attachmentSummaries: [],
      summaryDraft: '',
      reviewedByUser: false,
      migratedFrom: null,
    };
  }

  if (rawState.schemaVersion === SCHEMA_VERSION) {
    return { ...rawState };
  }

  const migrated = {
    schemaVersion: SCHEMA_VERSION,
    consentGranted: Boolean(rawState.consentGranted),
    intake: {
      schemeCategory: rawState.schemeCategory || 'all_dbt',
      failureMode: rawState.failureMode || 'aadhaar_mapper_inactive',
      jurisdiction: rawState.jurisdiction || 'All India',
      failureDate: rawState.failureDate || '',
      maskedAccountSuffix: rawState.maskedAccountSuffix || '',
      maskedReference: minimizeForExternal(rawState.maskedRef || rawState.maskedReference || ''),
      schemeNameNote: minimizeForExternal(rawState.userNotes || rawState.schemeNameNote || ''),
    },
    checkedItemIds: Array.isArray(rawState.checkedIds)
      ? [...rawState.checkedIds]
      : Array.isArray(rawState.checkedItemIds)
        ? [...rawState.checkedItemIds]
        : [],
    attachmentSummaries: Array.isArray(rawState.attachmentSummaries) ? [...rawState.attachmentSummaries] : [],
    summaryDraft: typeof rawState.summaryDraft === 'string' ? rawState.summaryDraft : '',
    reviewedByUser: false,
    migratedFrom: rawState.schemaVersion || 'unversioned',
    _rollbackSnapshot: {
      schemaVersion: rawState.schemaVersion || 'benefit-payment-reversal/v0',
      jurisdiction: rawState.jurisdiction || 'All India',
      failureMode: rawState.failureMode || 'aadhaar_mapper_inactive',
      checkedIds: Array.isArray(rawState.checkedIds) ? [...rawState.checkedIds] : [],
      maskedRef: rawState.maskedRef || '',
      userNotes: rawState.userNotes || '',
    },
  };

  return migrated;
}

/**
 * Safely rolls back a migrated v1 state to its pre-migration v0 snapshot.
 */
export function rollbackBenefitReversalState(v1State) {
  if (!v1State || typeof v1State !== 'object') return null;
  if (v1State._rollbackSnapshot) {
    return { ...v1State._rollbackSnapshot };
  }
  return {
    schemaVersion: 'benefit-payment-reversal/v0',
    jurisdiction: v1State.intake?.jurisdiction || 'All India',
    failureMode: v1State.intake?.failureMode || 'aadhaar_mapper_inactive',
    checkedIds: Array.isArray(v1State.checkedItemIds) ? [...v1State.checkedItemIds] : [],
    maskedRef: v1State.intake?.maskedReference || '',
    userNotes: v1State.intake?.schemeNameNote || '',
  };
}

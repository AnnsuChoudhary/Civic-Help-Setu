/**
 * Pure domain engine for the Public Hospital Essential Medicine Stock-Out
 * Reporting and Substitution Guidance Directory (#4302).
 *
 * Shared symmetrically by the React workspace and Vercel serverless API handler.
 * All relative imports carry explicit `.js` extensions for Node ESM compatibility.
 */

import {
  APPEAL_TARGETS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_REASONS,
  CORRECTION_RESOLUTIONS,
  EVIDENCE_CHECKLIST_TAGS,
  FACILITY_TIERS,
  FACILITY_TIER_LABELS,
  FOLLOWUP_LIMITS,
  FRESHNESS_MAX_AGE_DAYS,
  FRESHNESS_TIERS,
  MEDICINE_STOCKOUT_SCHEMA_VERSION,
  NA_ENDORSEMENT_OPTIONS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  PROGRAMME_SCOPES,
  PROGRESS_STAGES,
  RECORD_CATEGORIES,
  REVIEW_ACTIONS,
  SORT_OPTIONS,
  STOCKOUT_ISSUE_LABELS,
  STOCKOUT_ISSUE_TYPES,
  SUBMISSION_KINDS,
  SUBSTITUTION_OBSERVATIONS,
  VERIFICATION_STATUSES,
} from '../constants/medicineStockoutDirectory.js';
import {
  MEDICINE_STOCKOUT_SOURCE_CATALOG,
  MEDICINE_SUPPORTED_STATES,
} from '../data/medicineStockoutDirectoryCatalog.js';
import { sanitizePlainText, safeHttpUrl } from '../utils/safeContent.js';
import { inspectStringForPII } from './piiLeakageGuardService.js';

const RECORD_ID_REGEX = /^HMS-[A-Z0-9]{2,6}-[A-Z0-9]{2,12}-\d{3}$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const AUTHORITY_ORDER = Object.freeze({
  central: 0,
  state: 1,
  district: 2,
  municipal: 3,
  institutional: 4,
});

const SENSITIVE_PATTERNS = Object.freeze([
  {
    type: 'abha',
    label: 'ABHA Health ID (14-digit hyphenated format)',
    regex: /\b\d{2}-\d{4}-\d{4}-\d{4}\b/g,
  },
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
    regex: /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g,
  },
  {
    type: 'email',
    label: 'Email address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    type: 'bank_or_card',
    label: 'Long numeric sequence (possible bank, card, UHID, or unredacted reference)',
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

const CLINICAL_ADVICE_PATTERNS = Object.freeze([
  /\b(which|what)\s+(medicine|drug|tablet|capsule|syrup|brand|salt)\s+(should|can)\s+i\s+(take|buy|use)\s+instead\b/i,
  /\b(recommend|suggest)\s+(a\s+)?(substitute|alternative\s+(medicine|drug|tablet|salt|therapy)|treatment|dosage)\b/i,
  /\b(substitute|switch|replace)\s+(my|the|this)?\s*(medicine|drug|tablet|prescription|treatment|salt)\b/i,
  /\b(increase|reduce|double|halve|skip|stop|discontinue)\s+(my|the)?\s*(dose|dosage|medicine|tablet|treatment)\b/i,
]);

const FORBIDDEN_CLINICAL_KEYS = Object.freeze([
  'substituteMedicine',
  'recommendedSubstitute',
  'alternativeDrug',
  'dosageChange',
  'newDosage',
  'treatmentDecision',
  'clinicalDiagnosis',
]);

const SEARCH_SYNONYMS = Object.freeze({
  stockout: ['unavailable', 'shortage', 'supply', 'na', 'out', 'dispensary', 'warehouse'],
  unavailable: ['stockout', 'shortage', 'missing', 'na', 'dispensary'],
  substitute: ['substitution', 'generic', 'brand', 'prescriber', 'salt', 'clinical'],
  substitution: ['substitute', 'generic', 'prescriber', 'salt', 'clinical', 'boundary'],
  generic: ['inn', 'salt', 'jan', 'aushadhi', 'edl', 'nlem', 'substitution'],
  brand: ['generic', 'salt', 'substitution', 'jan', 'aushadhi'],
  janaushadhi: ['jan', 'aushadhi', 'pmbjp', 'retail', 'subsidized', 'generic'],
  edl: ['nlem', 'essential', 'formulary', 'tnmsc', 'rmscl', 'osmcl', 'kmscl', 'upmscl', 'wbmscl'],
  formulary: ['edl', 'nlem', 'tier', 'ptc', 'institutional'],
  dvdms: ['eaushadhi', 'e-aushadhi', 'warehouse', 'procurement', 'indent', 'supply'],
  jssk: ['maternal', 'pregnant', 'infant', 'newborn', 'nhm'],
  tb: ['ntep', 'dots', 'nikshay', 'tbcindia'],
  art: ['naco', 'hiv', 'nacp'],
  pmjay: ['ayushman', 'inpatient', 'nha', 'pmam'],
  na: ['endorsement', 'stamp', 'opd', 'institutional', 'counter'],
  delhi: ['dl', 'dghs', 'pgms', 'mcd', 'gnctd'],
  rajasthan: ['rj', 'rmscl', 'mndy', 'sampark', 'ddc'],
  tamil: ['tn', 'tnmsc', 'cmcell', 'gcc'],
  kerala: ['kl', 'kmscl', 'dhs', 'karunya'],
  odisha: ['or', 'osmcl', 'niramaya'],
  maharashtra: ['mh', 'arogya', 'bmc', 'grievances'],
  mumbai: ['bmc', 'maharashtra', 'mcgm'],
  uttar: ['up', 'upmscl', 'jansunwai'],
  bengal: ['wb', 'wbmscl', 'fpms'],
  cmo: ['district', 'cdmo', 'warehouse', 'cmho'],
  gro: ['institutional', 'superintendent', 'hospital', 'ptc'],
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
    const parsed = parseStrictIsoDate(referenceDate.slice(0, 10));
    if (parsed) return parsed;
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function normalizeUrlOrNull(rawUrl) {
  if (rawUrl === null || rawUrl === undefined || rawUrl === '') return { ok: true, url: null };
  if (typeof rawUrl !== 'string') return { ok: false, url: null };
  const safe = safeHttpUrl(rawUrl);
  if (!safe || !safe.startsWith('https://')) return { ok: false, url: null };
  try {
    const parsed = new URL(safe);
    if (parsed.username || parsed.password) return { ok: false, url: null };
    return { ok: true, url: safe };
  } catch {
    return { ok: false, url: null };
  }
}

export function scanForSensitiveInput(text) {
  const clean = typeof text === 'string' ? text : '';
  const hits = [];
  for (const rule of SENSITIVE_PATTERNS) {
    const regex = new RegExp(rule.regex.source, rule.regex.flags);
    if (regex.test(clean)) {
      hits.push({ type: rule.type, label: rule.label });
    }
  }
  const guardText = clean.replace(/https:\/\/[^\s]+/gi, (url) =>
    /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/i.test(url) ? url : 'https://official-url'
  );
  const guardResult = inspectStringForPII(guardText);
  if (!guardResult.clean) {
    for (const violation of guardResult.violations || []) {
      const mappedType = String(violation.type || 'pii').toLowerCase();
      if (!hits.some((h) => h.type === mappedType || h.label.includes(violation.type))) {
        hits.push({
          type: mappedType,
          label: `Sensitive identifier pattern (${violation.type})`,
        });
      }
    }
  }
  return {
    hasSensitive: hits.length > 0,
    hits,
  };
}

export function detectClinicalAdvicePrompt(input) {
  const reasons = [];
  const texts = [];
  if (typeof input === 'string') {
    texts.push(input);
  } else if (input && typeof input === 'object') {
    for (const field of ['userNotes', 'note', 'query', 'question', 'details']) {
      if (typeof input[field] === 'string' && input[field].trim()) {
        texts.push(input[field]);
      }
    }
    for (const key of FORBIDDEN_CLINICAL_KEYS) {
      if (input[key] !== undefined && input[key] !== null && String(input[key]).trim() !== '') {
        reasons.push(`Prohibited clinical field "${key}" is outside administrative stock-out scope.`);
      }
    }
  }
  const combined = texts.join(' ');
  for (const regex of CLINICAL_ADVICE_PATTERNS) {
    if (regex.test(combined)) {
      reasons.push(
        'Clinical substitution, dosage modification, or treatment advice cannot be provided here. Return to your prescribing doctor or Medical Officer.'
      );
      break;
    }
  }
  return {
    blocked: reasons.length > 0,
    reasons,
    notice: PRIVACY_AND_BOUNDARY_NOTICES.nonClinicalBoundary,
  };
}

export function validateSourceRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: ['Record must be an object.'] };
  }

  if (record.schemaVersion !== MEDICINE_STOCKOUT_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion "${record.schemaVersion}"; expected "${MEDICINE_STOCKOUT_SCHEMA_VERSION}".`
    );
  }
  if (typeof record.id !== 'string' || !RECORD_ID_REGEX.test(record.id)) {
    errors.push(`Invalid stable record id "${record.id}".`);
  }
  if (!Number.isInteger(record.recordVersion) || record.recordVersion < 1) {
    errors.push('recordVersion must be an integer >= 1.');
  }
  if (typeof record.title !== 'string' || !record.title.trim()) {
    errors.push('title is required.');
  }
  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`Invalid authorityLevel "${record.authorityLevel}".`);
  }
  if (!RECORD_CATEGORIES.includes(record.category)) {
    errors.push(`Invalid category "${record.category}".`);
  }
  if (!VERIFICATION_STATUSES.includes(record.verificationStatus)) {
    errors.push(`Invalid verificationStatus "${record.verificationStatus}".`);
  }
  if (!FRESHNESS_TIERS.includes(record.freshnessTier)) {
    errors.push(`Invalid freshnessTier "${record.freshnessTier}".`);
  }
  if (
    record.reviewIntervalDays !== undefined &&
    (!Number.isInteger(record.reviewIntervalDays) || record.reviewIntervalDays < 1)
  ) {
    errors.push('reviewIntervalDays must be a positive integer when provided.');
  }

  const j = record.jurisdiction;
  if (
    !j ||
    typeof j !== 'object' ||
    !AUTHORITY_LEVELS.includes(j.scope) ||
    !String(j.state || '').trim()
  ) {
    errors.push('jurisdiction.scope and jurisdiction.state are required.');
  } else if (j.scope !== record.authorityLevel) {
    errors.push('jurisdiction.scope must match authorityLevel.');
  }

  const s = record.source;
  if (!s || typeof s !== 'object') {
    errors.push('source metadata object is required.');
  } else {
    if (typeof s.title !== 'string' || !s.title.trim()) {
      errors.push('source.title is required.');
    }
    if (typeof s.issuingAuthority !== 'string' || !s.issuingAuthority.trim()) {
      errors.push('source.issuingAuthority is required.');
    }
    if (typeof s.jurisdiction !== 'string' || !s.jurisdiction.trim()) {
      errors.push('source.jurisdiction is required.');
    }
    const urlCheck = normalizeUrlOrNull(s.url);
    if (!urlCheck.ok) {
      errors.push('source.url must be null or a valid credential-free HTTPS URL.');
    }
    if (
      s.publicationDate !== null &&
      s.publicationDate !== undefined &&
      !isValidIsoDate(s.publicationDate)
    ) {
      errors.push(`Invalid source.publicationDate "${s.publicationDate}".`);
    }
    if (
      s.effectiveDate !== null &&
      s.effectiveDate !== undefined &&
      !isValidIsoDate(s.effectiveDate)
    ) {
      errors.push(`Invalid source.effectiveDate "${s.effectiveDate}".`);
    }
    if (!isValidIsoDate(s.lastVerifiedDate)) {
      errors.push(`Invalid or missing source.lastVerifiedDate "${s.lastVerifiedDate}".`);
    }
  }

  if (typeof record.officialRequirement !== 'string' || !record.officialRequirement.trim()) {
    errors.push('officialRequirement is required.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function evaluateSourceFreshness(record, referenceDate = new Date()) {
  const maxAgeDays =
    Number.isInteger(record?.reviewIntervalDays) && record.reviewIntervalDays > 0
      ? record.reviewIntervalDays
      : FRESHNESS_MAX_AGE_DAYS[record?.freshnessTier] ?? 30;
  const verifiedDt = parseStrictIsoDate(record?.source?.lastVerifiedDate);
  if (!verifiedDt) {
    return {
      maxAgeDays,
      ageDays: null,
      isStale: true,
      isFutureDated: false,
      status: 'invalid',
      canPresentAsCurrentVerified: false,
      warning: 'Verification date is missing or invalid; treat as unverified.',
    };
  }
  const refDay = toDayUtc(referenceDate);
  const ageDays = Math.floor((refDay.getTime() - verifiedDt.getTime()) / MS_PER_DAY);
  if (ageDays < 0) {
    return {
      maxAgeDays,
      ageDays,
      isStale: true,
      isFutureDated: true,
      status: 'invalid',
      canPresentAsCurrentVerified: false,
      warning: 'Last-verified date is in the future; source blocked from verified display.',
    };
  }
  const isStale = ageDays > maxAgeDays;
  const canPresentAsCurrentVerified =
    !isStale && record?.verificationStatus === 'verified';
  return {
    maxAgeDays,
    ageDays,
    isStale,
    isFutureDated: false,
    status: isStale ? 'stale' : 'current',
    canPresentAsCurrentVerified,
    warning: isStale
      ? `Source exceeds the ${maxAgeDays}-day review interval (${ageDays} days old) and cannot be presented as current verified fact.`
      : null,
  };
}

function recordsMateriallyEqual(a, b) {
  return (
    a.title === b.title &&
    a.authorityLevel === b.authorityLevel &&
    a.category === b.category &&
    a.verificationStatus === b.verificationStatus &&
    a.officialRequirement === b.officialRequirement &&
    a.source?.url === b.source?.url &&
    a.source?.lastVerifiedDate === b.source?.lastVerifiedDate
  );
}

export function applyReviewOverlay(record, overlay) {
  if (!overlay || typeof overlay !== 'object') {
    return {
      ...record,
      reviewMeta: {
        revision: 0,
        lastDecision: null,
        lastReviewer: null,
        lastReviewedAt: null,
        reason: null,
      },
    };
  }

  const next = {
    ...record,
    jurisdiction: { ...record.jurisdiction },
    source: { ...record.source },
    verificationStatus: overlay.statusOverride || record.verificationStatus,
    officialRequirement: overlay.correctedRequirement || record.officialRequirement,
    maintainerNote: overlay.maintainerNoteOverride || record.maintainerNote || '',
    reviewMeta: {
      revision: Number.isInteger(overlay.revision) ? overlay.revision : 1,
      lastDecision: overlay.lastDecision || null,
      lastReviewer: overlay.lastReviewer || null,
      lastReviewedAt: overlay.lastReviewedAt || null,
      reason: overlay.reason || null,
    },
  };
  if (overlay.correctedUrl !== undefined) {
    next.source.url = overlay.correctedUrl;
  }
  if (overlay.correctedLastVerifiedDate) {
    next.source.lastVerifiedDate = overlay.correctedLastVerifiedDate;
  }
  return next;
}

export function buildCatalogIndex(
  rawRecords = MEDICINE_STOCKOUT_SOURCE_CATALOG,
  { overlays = {}, referenceDate = new Date() } = {}
) {
  const byId = new Map();
  const invalidRecords = [];
  const duplicateConflicts = [];

  for (const raw of Array.isArray(rawRecords) ? rawRecords : []) {
    const validation = validateSourceRecord(raw);
    if (!validation.valid) {
      invalidRecords.push({ id: raw?.id || 'UNKNOWN', errors: validation.errors });
      continue;
    }
    const overlaid = applyReviewOverlay(raw, overlays[raw.id]);
    const existing = byId.get(overlaid.id);
    if (existing) {
      if (recordsMateriallyEqual(existing, overlaid)) {
        continue;
      }
      const conflictedExisting = {
        ...existing,
        verificationStatus: 'conflicting',
        hasConflict: true,
        conflictNote: 'Conflicting duplicate source entries detected during import.',
      };
      conflictedExisting.freshness = evaluateSourceFreshness(conflictedExisting, referenceDate);
      byId.set(overlaid.id, conflictedExisting);
      duplicateConflicts.push({
        id: overlaid.id,
        firstTitle: existing.title,
        secondTitle: overlaid.title,
      });
      continue;
    }
    overlaid.freshness = evaluateSourceFreshness(overlaid, referenceDate);
    overlaid.hasConflict = overlaid.verificationStatus === 'conflicting';
    byId.set(overlaid.id, overlaid);
  }

  return {
    records: [...byId.values()],
    invalidRecords,
    duplicateConflicts,
  };
}

export function getStockoutCatalog({
  overlays = {},
  referenceDate = new Date(),
  includeInvalid = false,
} = {}) {
  const index = buildCatalogIndex(MEDICINE_STOCKOUT_SOURCE_CATALOG, {
    overlays,
    referenceDate,
  });
  return includeInvalid ? index : index.records;
}

function tokenizeQuery(query) {
  const clean = sanitizePlainText(String(query || '').toLowerCase(), {
    max: 160,
    multiline: false,
  });
  const baseTerms = clean
    .split(/[^a-z0-9-]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  const expanded = new Set(baseTerms);
  for (const term of baseTerms) {
    for (const syn of SEARCH_SYNONYMS[term] || []) {
      expanded.add(syn);
    }
  }
  return { rawLower: clean, baseTerms, expandedTerms: [...expanded] };
}

function scoreRecordRelevance(record, tokens) {
  if (!tokens.rawLower) return 1;
  const idLower = record.id.toLowerCase();
  const haystack = [
    record.id,
    record.title,
    record.source?.title,
    record.source?.issuingAuthority,
    record.source?.jurisdiction,
    record.jurisdiction?.state,
    record.jurisdiction?.district,
    record.jurisdiction?.municipality,
    record.category,
    record.officialRequirement,
    record.explanatoryTip,
    record.communityObservation,
    ...(record.supportedIssueTypes || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  let score = 0;
  if (idLower === tokens.rawLower) score += 200;
  else if (idLower.includes(tokens.rawLower)) score += 90;
  if (haystack.includes(tokens.rawLower)) score += 45;

  for (const term of tokens.baseTerms) {
    if (haystack.includes(term)) score += 18;
  }
  for (const syn of tokens.expandedTerms) {
    if (!tokens.baseTerms.includes(syn) && haystack.includes(syn)) score += 6;
  }
  return score;
}

export function searchMedicineRecords(records, filters = {}) {
  const list = Array.isArray(records) ? records : [];
  const tokens = tokenizeQuery(filters.query || '');
  const stateFilter = sanitizePlainText(filters.state || '', { max: 80, multiline: false }).toLowerCase();
  const authorityFilter = String(filters.authorityLevel || '').trim();
  const categoryFilter = String(filters.category || '').trim();
  const idFilter = sanitizePlainText(filters.recordId || '', { max: 40, multiline: false }).toLowerCase();
  const statusFilter = String(filters.verificationStatus || '').trim();
  const freshnessFilter = String(filters.freshnessState || '').trim();
  const sortBy = SORT_OPTIONS.includes(filters.sortBy) ? filters.sortBy : 'relevance';

  const scored = [];
  for (const rec of list) {
    if (authorityFilter && rec.authorityLevel !== authorityFilter) continue;
    if (categoryFilter && rec.category !== categoryFilter) continue;
    if (statusFilter && rec.verificationStatus !== statusFilter) continue;
    if (idFilter && !rec.id.toLowerCase().includes(idFilter)) continue;

    if (stateFilter) {
      const recState = String(rec.jurisdiction?.state || '').toLowerCase();
      const recJurisdiction = String(rec.source?.jurisdiction || '').toLowerCase();
      const matchesState =
        recState === stateFilter ||
        recState === 'all-india / central' ||
        recJurisdiction.includes(stateFilter);
      if (!matchesState) continue;
    }

    if (freshnessFilter === 'current' && !rec.freshness?.canPresentAsCurrentVerified) continue;
    if (freshnessFilter === 'stale' && !rec.freshness?.isStale) continue;
    if (freshnessFilter === 'unverified' && rec.verificationStatus === 'verified') continue;

    const relevanceScore = scoreRecordRelevance(rec, tokens);
    if (tokens.rawLower && relevanceScore === 0) continue;

    scored.push({ record: rec, relevanceScore });
  }

  const verificationPriority = {
    verified: 0,
    partial: 1,
    conflicting: 2,
    unverified: 3,
    missing: 4,
    unsupported: 5,
    retired: 6,
  };

  scored.sort((a, b) => {
    const ra = a.record;
    const rb = b.record;
    if (sortBy === 'authority_tier') {
      const tierDiff =
        (AUTHORITY_ORDER[ra.authorityLevel] ?? 9) - (AUTHORITY_ORDER[rb.authorityLevel] ?? 9);
      if (tierDiff !== 0) return tierDiff;
      return ra.id.localeCompare(rb.id);
    }
    if (sortBy === 'last_verified_desc') {
      const dateCmp = String(rb.source?.lastVerifiedDate || '').localeCompare(
        String(ra.source?.lastVerifiedDate || '')
      );
      if (dateCmp !== 0) return dateCmp;
      return ra.id.localeCompare(rb.id);
    }
    if (sortBy === 'id_asc') {
      return ra.id.localeCompare(rb.id);
    }

    if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
    const tierDiff =
      (AUTHORITY_ORDER[ra.authorityLevel] ?? 9) - (AUTHORITY_ORDER[rb.authorityLevel] ?? 9);
    if (tierDiff !== 0) return tierDiff;
    const verDiff =
      (verificationPriority[ra.verificationStatus] ?? 9) -
      (verificationPriority[rb.verificationStatus] ?? 9);
    if (verDiff !== 0) return verDiff;
    const freshDiff =
      (ra.freshness?.isStale ? 1 : 0) - (rb.freshness?.isStale ? 1 : 0);
    if (freshDiff !== 0) return freshDiff;
    return ra.id.localeCompare(rb.id);
  });

  const rankingExplanationMap = {
    relevance:
      'Ordered deterministically by: (1) exact record ID or query term match, (2) authority tier (Central -> State -> District -> Municipal -> Institutional), (3) verification status, (4) current freshness, and (5) record ID tie-break.',
    authority_tier:
      'Ordered deterministically by authority tier (Central, State, District, Municipal, Institutional), then record ID.',
    last_verified_desc:
      'Ordered deterministically by latest source verification date (YYYY-MM-DD), then record ID.',
    id_asc: 'Ordered deterministically in ascending alphabetical order by stable record ID.',
  };

  return {
    items: scored.map((entry) => entry.record),
    total: scored.length,
    sortBy,
    rankingExplanation: rankingExplanationMap[sortBy],
  };
}

export function mapStockoutToAuthorities(caseInput = {}, catalogRecords = []) {
  const list = Array.isArray(catalogRecords) ? catalogRecords : [];
  const state = sanitizePlainText(caseInput.state || '', { max: 80, multiline: false });
  const facilityTier = FACILITY_TIERS.includes(caseInput.facilityTier)
    ? caseInput.facilityTier
    : 'unknown';
  const issueType = STOCKOUT_ISSUE_TYPES.includes(caseInput.issueType)
    ? caseInput.issueType
    : 'not_selected';
  const stateListed = MEDICINE_SUPPORTED_STATES.includes(state);

  const pickByLevel = (level) =>
    list.filter((rec) => {
      if (rec.authorityLevel !== level || rec.verificationStatus === 'retired') return false;
      if (level === 'state' && state && stateListed) {
        return rec.jurisdiction?.state?.toLowerCase() === state.toLowerCase();
      }
      return true;
    });

  const centralRecords = pickByLevel('central');
  const stateRecords = stateListed && state !== 'All-India / Central' ? pickByLevel('state') : [];
  const districtRecords = pickByLevel('district');
  const municipalRecords = pickByLevel('municipal');
  const institutionalRecords = pickByLevel('institutional');

  let primaryTier = 'institutional';
  let primaryReason =
    'Start at the treating hospital pharmacy counter & Medical Superintendent / Grievance Redressal Officer (GRO) for dated NA endorsement, alternate programme window checks, and prescriber review.';

  if (facilityTier === 'central_autonomous_hospital') {
    primaryTier = 'central';
    primaryReason =
      'Central / autonomous hospitals follow their institutional formulary and Central CPGRAMS / MoHFW channels rather than State Medical Services Corporations.';
  } else if (facilityTier === 'municipal_corporation_hospital') {
    primaryTier = 'municipal';
    primaryReason =
      'Municipal dispensaries and corporation hospitals report to the Municipal Corporation / ULB public health department alongside hospital GRO escalation.';
  } else if (issueType === 'vertical_programme_counter_redirect') {
    primaryTier = 'central';
    primaryReason =
      'Vertical programmes (JSSK, NTEP TB/DOTS, NACO ART, AB-PMJAY IPD) operate dedicated counters and helplines alongside hospital administration.';
  } else if (
    issueType === 'supply_chain_or_batch_quarantine' ||
    facilityTier === 'district_hospital' ||
    facilityTier === 'chc_sdh' ||
    facilityTier === 'phc_uphc'
  ) {
    primaryTier = stateRecords.length > 0 ? 'state' : 'district';
    primaryReason =
      'Confirm counter NA endorsement at the hospital first, then escalate recurring stock-outs to the District CMO / Drug Warehouse and State Medical Services Corporation / Health Helpline.';
  }

  return {
    primaryTier,
    primaryReason,
    stateSupported: stateListed,
    tiers: [
      {
        level: 'central',
        label: AUTHORITY_LEVEL_LABELS.central,
        roleSummary:
          'Sets NLEM benchmarks, NHM FDSI / JSSK policy, DVDMS supply-chain infrastructure, vertical programme helplines (NTEP 1800-11-6666, NACO 1097, PM-JAY 14555), PMBJP Jan Aushadhi boundaries, and CPGRAMS.',
        records: centralRecords,
      },
      {
        level: 'state',
        label: AUTHORITY_LEVEL_LABELS.state,
        roleSummary:
          stateListed && state !== 'All-India / Central'
            ? `Procures State EDL drugs via State MSC and resolves unresolved hospital stock-out grievances in ${state}.`
            : state === 'All-India / Central'
              ? 'Select a specific State/UT to view verified State Medical Services Corporation and health grievance portals.'
              : `No verified state procurement portal is bundled in Civic Help Setu for "${state || 'this state/UT'}". Verify your State Health Department (.gov.in / .nic.in) portal directly.`,
        records: stateRecords,
        unavailableStateWarning:
          Boolean(state) && !stateListed
            ? `No verified state-level medicine supply record is bundled for "${state}". Civic Help Setu intentionally omits unverified state portals.`
            : null,
      },
      {
        level: 'district',
        label: AUTHORITY_LEVEL_LABELS.district,
        roleSummary:
          'District CMO / CDMO and District Drug Warehouse supervise PHC/CHC/District Hospital stock replenishment (per-district phonebooks are intentionally marked missing rather than fabricated).',
        records: districtRecords,
      },
      {
        level: 'municipal',
        label: AUTHORITY_LEVEL_LABELS.municipal,
        roleSummary:
          'Municipal corporations oversee ULB dispensaries and corporation hospitals only; they do not govern state medical colleges or central autonomous hospitals.',
        records: municipalRecords,
      },
      {
        level: 'institutional',
        label: AUTHORITY_LEVEL_LABELS.institutional,
        roleSummary:
          'Hospital Pharmacy Store, Pharmacy & Therapeutics Committee (PTC), Medical Superintendent / GRO, and your prescribing doctor manage NA stamps, counter checks, and all clinical decisions.',
        records: institutionalRecords,
      },
    ],
  };
}

export function evaluateStockoutPlan(caseInput = {}) {
  const clinicalCheck = detectClinicalAdvicePrompt(caseInput);
  const piiNoteCheck = scanForSensitiveInput(
    [caseInput.userNotes, caseInput.facilityAlias, caseInput.medicineGenericNote].filter(Boolean).join(' ')
  );

  const warnings = [];
  const nextSteps = [];
  const timelineConflicts = [];
  const boundaryDistinctions = [
    {
      title: '1. Hospital Stock Status vs Clinical Substitution',
      detail:
        'Knowing whether an exact generic salt, strength, and dosage form is on the shelf is administrative stock information. Choosing an alternative medicine, changing strength, or altering therapy is strictly a clinical decision for your prescribing doctor / Medical Officer.',
    },
    {
      title: '2. Essential-Medicine List (NLEM/State EDL) vs Facility Formulary vs Shelf Stock',
      detail:
        'Being on NLEM or a State EDL does not guarantee a primary clinic stocks a specialist drug (Facility Formulary boundary) or that physical batches are available at the counter today (Actual Shelf Stock).',
    },
    {
      title: '3. Free Hospital Dispensary vs Subsidized Jan Aushadhi / Fair Price Outlets',
      detail:
        'Jan Aushadhi Kendras sell affordable generic medicines as paid retail stores and are distinct from the free hospital pharmacy counter unless the hospital issues an authorized local-purchase / replacement slip.',
    },
  ];

  if (clinicalCheck.blocked) {
    warnings.push(...clinicalCheck.reasons);
  }
  if (piiNoteCheck.hasSensitive) {
    warnings.push(
      `Potential personal or clinical identifier detected (${piiNoteCheck.hits.map((h) => h.label).join(', ')}). Remove patient names, Aadhaar, ABHA IDs, UHID/MRN numbers, phone numbers, and passwords.`
    );
  }

  const visitDt = parseStrictIsoDate(caseInput.visitDate);
  const rxDt = parseStrictIsoDate(caseInput.prescriptionDate);
  const naDt = parseStrictIsoDate(caseInput.naStampDate);
  const followDt = parseStrictIsoDate(caseInput.followupDate);

  if (rxDt && visitDt && rxDt.getTime() > visitDt.getTime()) {
    timelineConflicts.push(
      'Prescription date is later than the pharmacy visit date; verify both dates before submitting an escalation.'
    );
  }
  if (naDt && visitDt && naDt.getTime() < visitDt.getTime()) {
    timelineConflicts.push(
      'NA endorsement date is earlier than the pharmacy visit date; check which visit slip carries the stamp.'
    );
  }
  if (followDt && visitDt && followDt.getTime() < visitDt.getTime()) {
    timelineConflicts.push(
      'Follow-up date is earlier than the pharmacy visit date.'
    );
  }

  if (caseInput.facilityTier === 'unknown') {
    warnings.push(
      'Facility tier is currently Unknown. Confirm whether the clinic is a PHC, CHC, District Hospital, Medical College, Municipal Dispensary, or Central Institute because formularies differ by tier.'
    );
  }

  if (
    caseInput.state &&
    !MEDICINE_SUPPORTED_STATES.includes(caseInput.state)
  ) {
    warnings.push(
      `No verified state-specific free-medicine portal is bundled for "${caseInput.state}". Use national guidance here and verify your State Health Department (.gov.in / .nic.in) portal directly.`
    );
  }

  if (caseInput.substitutionObserved === 'Different strength or dosage form suggested (requires doctor review)' ||
      caseInput.substitutionObserved === 'Different active salt / therapeutic class suggested (clinical decision required)') {
    warnings.push(
      'Potential clinical substitution observed: do NOT accept a different active salt, strength, or dosage form without written review by your prescribing doctor / Medical Officer.'
    );
    nextSteps.push(
      'Return directly to your prescribing doctor / Medical Officer with the pharmacy counter note so only a clinician decides any change.'
    );
  } else if (caseInput.substitutionObserved === 'Same generic salt, strength, and dosage form (brand variance only)') {
    nextSteps.push(
      'Confirm that the active generic salt (INN), exact strength (mg/ml), and dosage form (e.g., plain vs sustained-release) match your prescription, and confirm any remaining doubt with the prescribing doctor or pharmacist.'
    );
  }

  if (caseInput.naEndorsement === 'NA stamp refused or counter gave verbal refusal only') {
    warnings.push(
      'Counter gave a verbal refusal without a dated NA stamp: note the date, time, counter/window number, and escalate politely to the Hospital Grievance Redressal Officer (GRO) / Medical Superintendent.'
    );
  } else if (caseInput.naEndorsement === 'Not requested yet') {
    nextSteps.push(
      'Ask the pharmacy counter for a dated "Not Available (NA)" endorsement on your OPD slip if the medicine is on the facility formulary.'
    );
  }

  if (caseInput.issueType === 'vertical_programme_counter_redirect') {
    nextSteps.push(
      'Check the dedicated programme window (JSSK maternity/newborn ward desk, NTEP TB/DOTS clinic, or NACO ART centre) before logging a general OPD stock-out.'
    );
  } else if (caseInput.issueType === 'outside_facility_tier_formulary') {
    nextSteps.push(
      'Confirm with your prescribing Medical Officer whether referral to a higher-tier hospital (SDH/DH/Medical College) is needed for drugs outside this clinic tier.'
    );
  } else {
    nextSteps.push(
      'Verify the posted Essential Medicine List / Formulary board near the pharmacy counter and keep only redacted administrative details in your local notes.'
    );
  }

  return {
    clinicalBlocked: clinicalCheck.blocked,
    hasPiiWarning: piiNoteCheck.hasSensitive,
    piiHits: piiNoteCheck.hits,
    timelineConflicts,
    warnings,
    nextSteps,
    boundaryDistinctions,
    neutralObservationLabel:
      'Reported patient counter observation (not an independently verified supply-chain audit or clinical evaluation)',
  };
}

export function generateStockoutSummary(
  caseInput = {},
  evaluation = {},
  evidenceItems = [],
  catalogRecords = [],
  { includeUnverified = false } = {}
) {
  const issueLabel = STOCKOUT_ISSUE_LABELS[caseInput.issueType] || 'Not selected';
  const tierLabel = FACILITY_TIER_LABELS[caseInput.facilityTier] || 'Unknown';
  const verifiedCitations = (Array.isArray(catalogRecords) ? catalogRecords : []).filter((rec) => {
    if (!rec?.source?.url) return false;
    if (includeUnverified) return true;
    return rec.freshness?.canPresentAsCurrentVerified === true;
  });

  const cleanNotes = sanitizePlainText(caseInput.userNotes || '', {
    max: FOLLOWUP_LIMITS.maxNoteLength,
    multiline: true,
  });
  const cleanMedicineSpec = sanitizePlainText(caseInput.medicineGenericNote || '', {
    max: 140,
    multiline: false,
  });
  const cleanFacilityAlias = sanitizePlainText(caseInput.facilityAlias || '', {
    max: FOLLOWUP_LIMITS.maxFacilityAliasLength,
    multiline: false,
  });

  const lines = [
    'PUBLIC HOSPITAL ESSENTIAL MEDICINE STOCK-OUT EVIDENCE SUMMARY (DRAFT FOR USER REVIEW)',
    `Schema Version: ${MEDICINE_STOCKOUT_SCHEMA_VERSION}`,
    `Review Status: ${evaluation?.neutralObservationLabel || 'Patient-reported counter observation'}`,
    '',
    '1. Administrative Context (Non-Clinical)',
    `- State / UT: ${caseInput.state || 'Not specified'}`,
    `- Facility Tier: ${tierLabel}`,
    `- Hospital / Counter Alias (keep unredacted slips offline): ${cleanFacilityAlias || '[FILL OFFLINE]'}`,
    `- Programme Scope: ${caseInput.programmeScope || 'Unknown / Not checked'}`,
    `- Issue Category: ${issueLabel}`,
    `- Prescribed Generic / Strength / Dosage Form (no patient diagnosis): ${cleanMedicineSpec || '[FILL OFFLINE]'}`,
    `- Substitution Observation: ${caseInput.substitutionObserved || 'Not recorded'}`,
    `- NA Endorsement Status: ${caseInput.naEndorsement || 'Not requested yet'}`,
    `- Progress Stage: ${caseInput.progress || 'Documenting counter gap'}`,
    '',
    '2. Dates Recorded',
    `- Prescription Date: ${caseInput.prescriptionDate || 'Not entered'}`,
    `- Pharmacy Visit Date: ${caseInput.visitDate || 'Not entered'}`,
    `- NA Stamp / Endorsement Date: ${caseInput.naStampDate || 'Not entered'}`,
    `- Follow-Up / Escalation Date: ${caseInput.followupDate || 'Not entered'}`,
    '',
    '3. Local Evidence Inventory (Metadata Only — Files Stay Local)',
  ];

  if (Array.isArray(evidenceItems) && evidenceItems.length > 0) {
    evidenceItems.forEach((item, idx) => {
      lines.push(
        `- [${idx + 1}] ${item.fileName} (${item.mimeType}, ${item.sizeLabel}, EXIF/Metadata stripped: ${item.metadataStripped ? 'Yes' : 'Manual check required'})`
      );
    });
  } else {
    lines.push('- No local files attached in browser.');
  }

  lines.push('', '4. Redacted Administrative Notes');
  lines.push(cleanNotes || 'No additional notes recorded.');

  if (evaluation?.timelineConflicts?.length) {
    lines.push('', '5. Timeline Warnings to Check Before Filing');
    evaluation.timelineConflicts.forEach((c) => lines.push(`- ${c}`));
  }

  lines.push('', '6. Currently Verified Official Sources (Excluding Stale / Unverified / Missing Records)');
  if (verifiedCitations.length > 0) {
    verifiedCitations.slice(0, 8).forEach((rec) => {
      lines.push(
        `- [${rec.id}] ${rec.title} | Authority: ${rec.source.issuingAuthority} | Jurisdiction: ${rec.source.jurisdiction} | URL: ${rec.source.url} | Last verified: ${rec.source.lastVerifiedDate}`
      );
    });
  } else {
    lines.push('- No current verified portal URLs matched this filter; verify at Hospital GRO or State Health Portal.');
  }

  lines.push(
    '',
    '7. Mandatory Boundaries',
    `- ${PRIVACY_AND_BOUNDARY_NOTICES.nonClinicalBoundary}`,
    `- ${PRIVACY_AND_BOUNDARY_NOTICES.noSubmissionGuarantee}`
  );

  return lines.join('\n').slice(0, FOLLOWUP_LIMITS.maxSummaryLength);
}

export function validateCorrectionPayload(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }

  if (!SUBMISSION_KINDS.includes(body.submissionKind)) {
    errors.push(`submissionKind must be one of: ${SUBMISSION_KINDS.join(', ')}.`);
  }
  if (body.submissionKind === 'classification_appeal' && !APPEAL_TARGETS.includes(body.appealTarget)) {
    errors.push(`appealTarget must be one of: ${APPEAL_TARGETS.join(', ')}.`);
  }
  if (!CORRECTION_REASONS.includes(body.reason)) {
    errors.push(`reason must be one of: ${CORRECTION_REASONS.join(', ')}.`);
  }
  if (body.recordId !== undefined && body.recordId !== null && body.recordId !== '') {
    if (typeof body.recordId !== 'string' || !RECORD_ID_REGEX.test(body.recordId.trim())) {
      errors.push('recordId must match stable format HMS-XX-XXXX-000 when provided.');
    }
  }
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  if (note.length < 10 || note.length > FOLLOWUP_LIMITS.maxNoteLength) {
    errors.push(`note must be between 10 and ${FOLLOWUP_LIMITS.maxNoteLength} characters.`);
  }
  if (body.proposedUrl !== undefined && body.proposedUrl !== null && body.proposedUrl !== '') {
    const urlCheck = normalizeUrlOrNull(body.proposedUrl);
    if (!urlCheck.ok) {
      errors.push('proposedUrl must be a valid credential-free HTTPS URL.');
    }
  }

  const pii = scanForSensitiveInput(
    [note, body.proposedUrl, body.state].filter((v) => typeof v === 'string').join(' ')
  );
  if (pii.hasSensitive) {
    errors.push(
      `Personal or credential data blocked (${pii.hits.map((h) => h.label).join(', ')}). Submit non-personal factual notes only.`
    );
  }

  const clinical = detectClinicalAdvicePrompt({ note });
  if (clinical.blocked) {
    errors.push(...clinical.reasons);
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      submissionKind: body.submissionKind,
      appealTarget: body.appealTarget || null,
      reason: body.reason,
      recordId: body.recordId ? String(body.recordId).trim() : null,
      state: body.state ? sanitizePlainText(body.state, { max: 80, multiline: false }) : null,
      proposedUrl: body.proposedUrl ? String(body.proposedUrl).trim() : null,
      note: sanitizePlainText(note, { max: FOLLOWUP_LIMITS.maxNoteLength, multiline: true }),
    },
  };
}

export function validateReviewTransition(body, currentRecord) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Review payload must be a JSON object.'] };
  }
  if (typeof body.recordId !== 'string' || !RECORD_ID_REGEX.test(body.recordId.trim())) {
    errors.push('Valid recordId is required.');
  }
  if (!REVIEW_ACTIONS.includes(body.action)) {
    errors.push(`action must be one of: ${REVIEW_ACTIONS.join(', ')}.`);
  }
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (reason.length < 5 || reason.length > 500) {
    errors.push('reason must be between 5 and 500 characters.');
  }

  if (body.action === 'correct') {
    const hasFieldChange =
      body.correctedUrl !== undefined ||
      (typeof body.correctedRequirement === 'string' && body.correctedRequirement.trim()) ||
      (typeof body.correctedLastVerifiedDate === 'string' && body.correctedLastVerifiedDate.trim());
    if (!hasFieldChange) {
      errors.push('correct action requires at least one corrected field.');
    }
    if (body.correctedUrl !== undefined && body.correctedUrl !== null && body.correctedUrl !== '') {
      if (!normalizeUrlOrNull(body.correctedUrl).ok) {
        errors.push('correctedUrl must be null or a valid HTTPS URL.');
      }
    }
    if (
      body.correctedLastVerifiedDate !== undefined &&
      body.correctedLastVerifiedDate !== null &&
      body.correctedLastVerifiedDate !== '' &&
      !isValidIsoDate(body.correctedLastVerifiedDate)
    ) {
      errors.push('correctedLastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
    }
  }

  const pii = scanForSensitiveInput(
    [reason, body.correctedRequirement, body.maintainerNoteOverride]
      .filter((v) => typeof v === 'string')
      .join(' ')
  );
  if (pii.hasSensitive) {
    errors.push('Review payload must not contain personal or credential data.');
  }

  const targetStatusByAction = {
    approve: 'verified',
    correct: 'verified',
    needs_correction: 'unverified',
    retire: 'retired',
    reopen: 'unverified',
  };

  if (currentRecord?.verificationStatus === 'retired' && body.action === 'approve') {
    errors.push('Retired records must be reopened before being approved.');
  }

  return {
    valid: errors.length === 0,
    errors,
    nextStatus: targetStatusByAction[body.action] || 'unverified',
  };
}

export function validateCorrectionResolution(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Resolution payload must be an object.'] };
  }
  if (typeof body.receiptCode !== 'string' || !/^HMS-COR-[A-F0-9]{4}-[A-F0-9]{4}$/i.test(body.receiptCode.trim())) {
    errors.push('Valid receiptCode (HMS-COR-XXXX-XXXX) is required.');
  }
  if (!CORRECTION_RESOLUTIONS.includes(body.resolution)) {
    errors.push(`resolution must be one of: ${CORRECTION_RESOLUTIONS.join(', ')}.`);
  }
  const reason = typeof body.resolutionReason === 'string' ? body.resolutionReason.trim() : '';
  if (reason.length < 5 || reason.length > 500) {
    errors.push('resolutionReason must be between 5 and 500 characters.');
  }
  const pii = scanForSensitiveInput(reason);
  if (pii.hasSensitive) {
    errors.push('resolutionReason must not contain personal data.');
  }
  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      receiptCode: body.receiptCode ? body.receiptCode.trim().toUpperCase() : '',
      resolution: body.resolution,
      resolutionReason: sanitizePlainText(reason, { max: 500, multiline: true }),
    },
  };
}

export function computeRecordDiff(beforeRecord, afterRecord) {
  const fields = [
    ['verificationStatus', beforeRecord?.verificationStatus, afterRecord?.verificationStatus],
    ['source.url', beforeRecord?.source?.url ?? null, afterRecord?.source?.url ?? null],
    ['source.lastVerifiedDate', beforeRecord?.source?.lastVerifiedDate ?? null, afterRecord?.source?.lastVerifiedDate ?? null],
    ['officialRequirement', beforeRecord?.officialRequirement ?? '', afterRecord?.officialRequirement ?? ''],
    ['maintainerNote', beforeRecord?.maintainerNote ?? '', afterRecord?.maintainerNote ?? ''],
  ];
  return fields
    .filter(([, prev, next]) => prev !== next)
    .map(([field, from, to]) => ({ field, from, to }));
}

export {
  EVIDENCE_CHECKLIST_TAGS,
  NA_ENDORSEMENT_OPTIONS,
  PROGRAMME_SCOPES,
  PROGRESS_STAGES,
  SUBSTITUTION_OBSERVATIONS,
};

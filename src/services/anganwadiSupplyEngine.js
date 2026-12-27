/**
 * Pure, Node-ESM-safe domain engine for the Anganwadi Service Delivery and
 * Nutrition Supply Monitoring Navigator (#4288).
 *
 * Shared between the React workspace and the Vercel serverless API handler.
 * All relative imports carry explicit `.js` extensions for Node ESM compatibility.
 */

import {
  ANGANWADI_ISSUE_LABELS,
  ANGANWADI_ISSUE_TYPES,
  ANGANWADI_PROCESS_ACTOR_LABELS,
  ANGANWADI_PROCESS_ACTORS,
  ANGANWADI_PROCESS_EVENT_LIMITS,
  ANGANWADI_PROCESS_STAGE_LABELS,
  ANGANWADI_PROCESS_STAGES,
  ANGANWADI_SUPPLY_SCHEMA_VERSION,
  APPEAL_TARGETS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  BENEFICIARY_GROUP_LABELS,
  CENTRE_SERVICE_STATUS_LABELS,
  CORRECTION_REASONS,
  CORRECTION_RESOLUTIONS,
  EVIDENCE_POLICY,
  FRESHNESS_MAX_AGE_DAYS,
  FRESHNESS_TIERS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  REVIEW_ACTIONS,
  SCHEDULE_OBSERVATION_SOURCE_LABELS,
  SORT_OPTIONS,
  SUBMISSION_KINDS,
  VERIFICATION_STATUSES,
} from '../constants/anganwadiSupply.js';
import { ANGANWADI_SOURCE_CATALOG } from '../data/anganwadiSupplyCatalog.js';
import { sanitizePlainText, safeHttpUrl } from '../utils/safeContent.js';

const RECORD_ID_REGEX = /^AWC-[A-Z0-9]{2,6}-[A-Z0-9]{2,12}-\d{3}$/;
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
  { type: 'aadhaar', label: '12-digit number (possible Aadhaar / personal ID)', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { type: 'pan', label: 'PAN-like identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { type: 'phone', label: 'Indian mobile number', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { type: 'email', label: 'Email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi },
  { type: 'bank_account', label: 'Long numeric sequence (possible bank/account ID)', regex: /\b\d{9,18}\b/g },
  { type: 'upi', label: 'UPI handle', regex: /\b[a-zA-Z0-9._-]{2,}@(ybl|okaxis|okhdfcbank|okicici|oksbi|paytm|upi|ibl|axl)\b/gi },
  { type: 'otp_or_password', label: 'OTP / password / PIN mention with value', regex: /\b(?:otp|password|pin|cvv)\b(?:\s*(?:is|:|=|-)\s*\S{3,}|\s+\d{3,})/gi },
  { type: 'child_health', label: 'Child-level health metric (SAM/MAM/MUAC/clinical value)', regex: /\b(?:(?:sam|mam)\s+(?:child|baby|infant)|muac\s*[:=]?\s*\d+(?:\.\d+)?|(?:birth\s*weight|hemoglobin)\s*[:=]?\s*\d+(?:\.\d+)?)\b/gi },
]);

export function parseIsoDateStrict(value) {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_REGEX.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidHttpsUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const cleaned = safeHttpUrl(url.trim());
  if (!cleaned) return false;
  try {
    return new URL(cleaned).protocol === 'https:';
  } catch {
    return false;
  }
}

export function scanForSensitiveInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasSensitiveData: false, findings: [] };
  }
  const findings = [];
  for (const pattern of SENSITIVE_PATTERNS) {
    pattern.regex.lastIndex = 0;
    if (pattern.regex.test(text)) {
      findings.push({ type: pattern.type, label: pattern.label });
    }
  }
  return { hasSensitiveData: findings.length > 0, findings };
}

/**
 * Evaluates configurable source freshness by information volatility tier.
 * Flags missing, invalid, future-dated, and stale records visibly and blocks
 * them from being presented as current verified facts.
 */
export function evaluateAnganwadiFreshness(
  record,
  referenceDate = new Date(),
  freshnessPolicy = FRESHNESS_MAX_AGE_DAYS
) {
  const tier = record?.freshnessTier;
  const maxAgeDays = freshnessPolicy?.[tier] ?? null;
  const status = record?.verificationStatus;
  const lastVerifiedRaw = record?.source?.lastVerifiedDate;

  if (!Number.isInteger(maxAgeDays) || maxAgeDays < 1) {
    return {
      freshnessState: 'unknown_tier',
      ageDays: null,
      maxAgeDays: null,
      isStale: true,
      canPresentAsCurrentVerified: false,
      reason: 'Freshness tier is missing or unsupported.',
    };
  }

  if (lastVerifiedRaw === null || lastVerifiedRaw === undefined || lastVerifiedRaw === '') {
    return {
      freshnessState: 'missing',
      ageDays: null,
      maxAgeDays,
      isStale: true,
      canPresentAsCurrentVerified: false,
      reason: 'Last-verified date is missing.',
    };
  }

  const verifiedDate = parseIsoDateStrict(lastVerifiedRaw);
  if (!verifiedDate) {
    return {
      freshnessState: 'invalid_date',
      ageDays: null,
      maxAgeDays,
      isStale: true,
      canPresentAsCurrentVerified: false,
      reason: 'Last-verified date is invalid.',
    };
  }

  const refDate = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (!Number.isFinite(refDate.getTime())) {
    return {
      freshnessState: 'invalid_reference',
      ageDays: null,
      maxAgeDays,
      isStale: true,
      canPresentAsCurrentVerified: false,
      reason: 'Reference date is invalid.',
    };
  }

  const refMidnightUtc = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
  const ageDays = Math.floor((refMidnightUtc - verifiedDate.getTime()) / MS_PER_DAY);

  if (ageDays < 0) {
    return {
      freshnessState: 'future_dated',
      ageDays,
      maxAgeDays,
      isStale: true,
      canPresentAsCurrentVerified: false,
      reason: 'Last-verified date is in the future and cannot be trusted.',
    };
  }

  if (ageDays > maxAgeDays) {
    return {
      freshnessState: 'stale',
      ageDays,
      maxAgeDays,
      isStale: true,
      canPresentAsCurrentVerified: false,
      reason: `Last checked ${ageDays} day(s) ago (exceeds ${maxAgeDays}-day review interval for ${tier}).`,
    };
  }

  const isStatusVerified = status === 'verified';
  return {
    freshnessState: isStatusVerified ? 'fresh' : 'unverified_status',
    ageDays,
    maxAgeDays,
    isStale: false,
    canPresentAsCurrentVerified: isStatusVerified,
    reason: isStatusVerified
      ? `Verified within ${maxAgeDays}-day review interval (${ageDays} day(s) old).`
      : `Source status is "${status}" — confirm directly with the authority before relying on it.`,
  };
}

/**
 * Validates an individual catalog source record at ingestion time.
 */
export function validateAnganwadiRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: ['Record must be an object.'] };
  }

  if (!record.id || typeof record.id !== 'string' || !RECORD_ID_REGEX.test(record.id.trim())) {
    errors.push('id must match pattern AWC-<SCOPE>-<CODE>-<NNN>.');
  }
  if (record.schemaVersion !== ANGANWADI_SUPPLY_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be "${ANGANWADI_SUPPLY_SCHEMA_VERSION}".`);
  }
  if (!Number.isInteger(record.recordVersion) || record.recordVersion < 1) {
    errors.push('recordVersion must be an integer >= 1.');
  }
  if (!record.title || typeof record.title !== 'string' || !record.title.trim()) {
    errors.push('title is required.');
  }
  if (!AUTHORITY_LEVELS.includes(record.authorityLevel)) {
    errors.push(`authorityLevel must be one of: ${AUTHORITY_LEVELS.join(', ')}.`);
  }
  if (!RECORD_CATEGORIES.includes(record.category)) {
    errors.push(`category must be one of: ${RECORD_CATEGORIES.join(', ')}.`);
  }
  if (!VERIFICATION_STATUSES.includes(record.verificationStatus)) {
    errors.push(`verificationStatus must be one of: ${VERIFICATION_STATUSES.join(', ')}.`);
  }
  if (!FRESHNESS_TIERS.includes(record.freshnessTier)) {
    errors.push(`freshnessTier must be one of: ${FRESHNESS_TIERS.join(', ')}.`);
  }

  const jur = record.jurisdiction;
  if (!jur || typeof jur !== 'object' || !AUTHORITY_LEVELS.includes(jur.scope) || !jur.state || typeof jur.state !== 'string') {
    errors.push('jurisdiction.scope and jurisdiction.state are required.');
  }

  const src = record.source;
  if (!src || typeof src !== 'object') {
    errors.push('source object is required.');
  } else {
    if (!src.title || typeof src.title !== 'string' || !src.title.trim()) {
      errors.push('source.title is required.');
    }
    if (!src.issuingAuthority || typeof src.issuingAuthority !== 'string' || !src.issuingAuthority.trim()) {
      errors.push('source.issuingAuthority is required.');
    }
    if (!src.jurisdiction || typeof src.jurisdiction !== 'string' || !src.jurisdiction.trim()) {
      errors.push('source.jurisdiction is required.');
    }
    if (!isValidHttpsUrl(src.url)) {
      errors.push('source.url must be a valid HTTPS URL without embedded credentials.');
    }
    if (src.publicationDate !== null && src.publicationDate !== undefined && !parseIsoDateStrict(src.publicationDate)) {
      errors.push('source.publicationDate must be null or a valid YYYY-MM-DD calendar date.');
    }
    if (src.effectiveDate !== null && src.effectiveDate !== undefined && !parseIsoDateStrict(src.effectiveDate)) {
      errors.push('source.effectiveDate must be null or a valid YYYY-MM-DD calendar date.');
    }
    const verifiedDate = parseIsoDateStrict(src.lastVerifiedDate);
    if (!verifiedDate) {
      errors.push('source.lastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
    } else if (src.publicationDate) {
      const pubDate = parseIsoDateStrict(src.publicationDate);
      if (pubDate && pubDate.getTime() > verifiedDate.getTime()) {
        errors.push('source.publicationDate cannot be later than source.lastVerifiedDate.');
      }
    }
  }

  if (!Array.isArray(record.supportedIssueTypes) || record.supportedIssueTypes.length === 0) {
    errors.push('supportedIssueTypes must be a non-empty array.');
  } else {
    for (const issue of record.supportedIssueTypes) {
      if (!ANGANWADI_ISSUE_TYPES.includes(issue) || issue === 'not_selected') {
        errors.push(`Invalid supportedIssueTypes entry: ${issue}`);
      }
    }
  }

  for (const field of ['officialRequirement', 'explanatoryTip', 'maintainerNote', 'limitationNotice']) {
    if (!record[field] || typeof record[field] !== 'string' || !record[field].trim()) {
      errors.push(`${field} is required.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates and deduplicates an imported/refreshed catalog batch.
 * Identical duplicates collapse deterministically; conflicting duplicates are rejected.
 */
export function importAnganwadiSourceBatch(records = []) {
  if (!Array.isArray(records)) {
    return { ok: false, accepted: [], deduplicatedIds: [], errors: [{ id: null, errors: ['Input must be an array.'] }] };
  }

  const byId = new Map();
  const deduplicatedIds = [];
  const errors = [];

  for (const rec of records) {
    const check = validateAnganwadiRecord(rec);
    if (!check.valid) {
      errors.push({ id: rec?.id || null, errors: check.errors });
      continue;
    }

    const prior = byId.get(rec.id);
    if (prior) {
      if (JSON.stringify(prior) === JSON.stringify(rec)) {
        if (!deduplicatedIds.includes(rec.id)) deduplicatedIds.push(rec.id);
      } else {
        errors.push({
          id: rec.id,
          errors: [`Conflicting duplicate recordId "${rec.id}" encountered during import.`],
        });
      }
      continue;
    }

    byId.set(rec.id, rec);
  }

  return {
    ok: errors.length === 0,
    accepted: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id, 'en')),
    deduplicatedIds,
    errors,
  };
}

/**
 * Returns the catalog merged with live maintainer review overlay and evaluated freshness.
 */
export function getAnganwadiCatalog({
  records = ANGANWADI_SOURCE_CATALOG,
  overlay = {},
  referenceDate = new Date(),
  freshnessPolicy = FRESHNESS_MAX_AGE_DAYS,
  includeRetired = false,
} = {}) {
  const imported = importAnganwadiSourceBatch(records);
  const items = [];

  for (const base of imported.accepted) {
    const review = overlay && typeof overlay === 'object' ? overlay[base.id] : null;
    const verificationStatus = review?.status && VERIFICATION_STATUSES.includes(review.status)
      ? review.status
      : base.verificationStatus;

    if (!includeRetired && verificationStatus === 'retired') continue;

    const merged = {
      ...base,
      verificationStatus,
      officialRequirement:
        typeof review?.officialRequirement === 'string' && review.officialRequirement.trim()
          ? sanitizePlainText(review.officialRequirement, { max: 1200, multiline: true })
          : base.officialRequirement,
      explanatoryTip:
        typeof review?.explanatoryTip === 'string' && review.explanatoryTip.trim()
          ? sanitizePlainText(review.explanatoryTip, { max: 800, multiline: true })
          : base.explanatoryTip,
      maintainerNote:
        typeof review?.maintainerNote === 'string' && review.maintainerNote.trim()
          ? sanitizePlainText(review.maintainerNote, { max: 800, multiline: true })
          : base.maintainerNote,
      limitationNotice:
        typeof review?.limitationNotice === 'string' && review.limitationNotice.trim()
          ? sanitizePlainText(review.limitationNotice, { max: 600, multiline: true })
          : base.limitationNotice,
      source: {
        ...base.source,
        url: review?.url && isValidHttpsUrl(review.url) ? review.url : base.source.url,
        lastVerifiedDate: review?.lastVerifiedDate || base.source.lastVerifiedDate,
      },
      reviewMeta: review
        ? {
            revision: review.revision ?? 0,
            lastAction: review.action || review.lastAction || null,
            reviewedAt: review.reviewedAt || null,
          }
        : { revision: 0, lastAction: null, reviewedAt: null },
    };

    const freshness = evaluateAnganwadiFreshness(merged, referenceDate, freshnessPolicy);
    items.push({
      ...merged,
      freshness,
    });
  }

  return items;
}

const DOMAIN_SYNONYMS = Object.freeze({
  thr: 'take home ration supplementary nutrition',
  hcm: 'hot cooked meal',
  awc: 'anganwadi centre',
  aww: 'anganwadi worker',
  awh: 'anganwadi helper',
  vhsnd: 'nutrition health day immunisation',
  vhsnc: 'village health sanitation nutrition committee panchayat',
  mas: 'mahila arogya samiti urban ward',
  cdpo: 'child development project officer block',
  dpo: 'district programme officer',
  dgro: 'district grievance redressal officer nfsa',
  ecce: 'early childhood care education preschool',
  poshan: 'poshan tracker growth monitoring',
  icds: 'integrated child development services wcd',
});

function expandTokens(phrase) {
  const rawTokens = sanitizePlainText(phrase || '', { max: 120, multiline: false })
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  return rawTokens.map((tok) => ({
    raw: tok,
    expanded: DOMAIN_SYNONYMS[tok] ? [tok, ...DOMAIN_SYNONYMS[tok].split(' ')] : [tok],
  }));
}

/**
 * Deterministic multi-factor search with ranking explanation.
 */
export function searchAnganwadiRecords(records = [], filters = {}) {
  const activeFilters = {
    query: sanitizePlainText(filters.query || '', { max: 120, multiline: false }),
    authorityLevel: AUTHORITY_LEVELS.includes(filters.authorityLevel) ? filters.authorityLevel : '',
    state: sanitizePlainText(filters.state || '', { max: 60, multiline: false }),
    category: RECORD_CATEGORIES.includes(filters.category) ? filters.category : '',
    recordId: sanitizePlainText(filters.recordId || '', { max: 40, multiline: false }),
    verificationStatus: VERIFICATION_STATUSES.includes(filters.verificationStatus)
      ? filters.verificationStatus
      : '',
    freshnessState: sanitizePlainText(filters.freshnessState || '', { max: 30, multiline: false }),
  };

  const sortBy = SORT_OPTIONS.includes(filters.sortBy) ? filters.sortBy : 'relevance';
  const tokenGroups = expandTokens(activeFilters.query);
  const results = [];

  for (const record of records) {
    if (activeFilters.authorityLevel && record.authorityLevel !== activeFilters.authorityLevel) continue;
    if (activeFilters.state && record.jurisdiction?.state !== activeFilters.state) continue;
    if (activeFilters.category && record.category !== activeFilters.category) continue;
    if (
      activeFilters.recordId &&
      !record.id.toLowerCase().includes(activeFilters.recordId.toLowerCase())
    ) {
      continue;
    }
    if (activeFilters.verificationStatus && record.verificationStatus !== activeFilters.verificationStatus) {
      continue;
    }
    if (activeFilters.freshnessState) {
      if (activeFilters.freshnessState === 'stale' && !record.freshness?.isStale) continue;
      if (activeFilters.freshnessState === 'fresh' && !record.freshness?.canPresentAsCurrentVerified) continue;
    }

    const matchedFields = [];
    let score = 0;

    if (tokenGroups.length > 0) {
      const buckets = [
        { name: 'id', text: (record.id || '').toLowerCase(), weight: 15 },
        { name: 'title', text: (record.title || '').toLowerCase(), weight: 10 },
        { name: 'authority', text: (record.source?.issuingAuthority || '').toLowerCase(), weight: 8 },
        { name: 'jurisdiction', text: `${record.jurisdiction?.state || ''} ${record.source?.jurisdiction || ''}`.toLowerCase(), weight: 7 },
        { name: 'category', text: (record.category || '').toLowerCase(), weight: 6 },
        { name: 'officialRequirement', text: (record.officialRequirement || '').toLowerCase(), weight: 5 },
        { name: 'explanatoryTip', text: (record.explanatoryTip || '').toLowerCase(), weight: 3 },
      ];

      let allMatched = true;
      for (const group of tokenGroups) {
        let groupMatched = false;
        for (const bucket of buckets) {
          if (group.expanded.some((term) => bucket.text.includes(term))) {
            score += bucket.weight;
            groupMatched = true;
            if (!matchedFields.includes(bucket.name)) matchedFields.push(bucket.name);
          }
        }
        if (!groupMatched) {
          allMatched = false;
          break;
        }
      }
      if (!allMatched) continue;
    }

    if (record.freshness?.canPresentAsCurrentVerified) score += 2;
    if (activeFilters.state && record.jurisdiction?.state === activeFilters.state) score += 10;

    const matchExplanation =
      matchedFields.length > 0
        ? `Matched fields: ${matchedFields.join(', ')}. Tie-breaker: authority tier then record ID. ${PRIVACY_AND_BOUNDARY_NOTICES.eligibilityBoundary}`
        : `Baseline order: authority tier then record ID (relevance score ${score}). ${PRIVACY_AND_BOUNDARY_NOTICES.eligibilityBoundary}`;

    results.push({
      ...record,
      matchScore: score,
      matchedFields,
      matchExplanation,
    });
  }

  results.sort((a, b) => {
    switch (sortBy) {
      case 'authority_asc':
        return (
          (AUTHORITY_ORDER[a.authorityLevel] ?? 9) - (AUTHORITY_ORDER[b.authorityLevel] ?? 9) ||
          a.id.localeCompare(b.id, 'en')
        );
      case 'last_verified_desc':
        return (
          (b.source?.lastVerifiedDate || '').localeCompare(a.source?.lastVerifiedDate || '') ||
          a.id.localeCompare(b.id, 'en')
        );
      case 'title_asc':
        return a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id, 'en');
      case 'id_asc':
        return a.id.localeCompare(b.id, 'en');
      case 'relevance':
      default:
        return (
          b.matchScore - a.matchScore ||
          (AUTHORITY_ORDER[a.authorityLevel] ?? 9) - (AUTHORITY_ORDER[b.authorityLevel] ?? 9) ||
          a.id.localeCompare(b.id, 'en')
        );
    }
  });

  return {
    items: results,
    totalCount: results.length,
    activeFilters,
    sortBy,
    rankingDescription:
      'Ranked deterministically by weighted field matches (id: 15, title: 10, authority: 8, jurisdiction: 7, category: 6, official text: 5, tip: 3) + verified freshness (+2), broken deterministically by authority tier and record ID.',
  };
}

/**
 * Maps user journey steps to Central, State, District, Municipal, and Institutional
 * responsibilities without inventing missing local contacts or unsupported state portals.
 */
export function mapAnganwadiToAuthorities({
  issueType = 'thr_shortfall_or_disruption',
  state = 'Uttar Pradesh',
  records = [],
  referenceDate = new Date(),
} = {}) {
  const catalog =
    records.length > 0 && records[0]?.freshness
      ? records
      : getAnganwadiCatalog({
          records: records.length > 0 ? records : ANGANWADI_SOURCE_CATALOG,
          referenceDate,
        });

  const findById = (id) => catalog.find((r) => r.id === id) || null;
  const stateRecords =
    state && state !== 'All-India / Central'
      ? catalog.filter(
          (r) =>
            r.authorityLevel === 'state' &&
            r.jurisdiction?.state === state &&
            r.category === 'state_grievance_portal'
        )
      : [];

  const primaryStatePortal =
    stateRecords.find((r) => r.id.includes('JANSUNWAI') || r.id.includes('HELPLINE')) ||
    stateRecords[0] ||
    null;
  const stateDeptPortal = stateRecords.find((r) => r !== primaryStatePortal) || null;

  const isRti = issueType === 'request_stock_or_attendance_records';
  const isHealthConvergence =
    issueType === 'vhsnd_immunisation_referral_gap' ||
    issueType === 'growth_monitoring_scale_fault';
  const isFollowUp = issueType === 'grievance_acknowledgement_or_response';

  const steps = [];

  if (isRti) {
    steps.push({
      step: 1,
      stage: 'Identify the State/District PIO holding centre stock or inspection registers',
      authorityLevel: 'district',
      status: 'missing',
      note: 'Individual AWC stock registers, THR distribution logs, and inspection reports are held by Block CDPO / District WCD Public Information Officers under State RTI rules, not Central RTI Online.',
      record: findById('AWC-IN-DIST-010'),
    });
    steps.push({
      step: 2,
      stage: primaryStatePortal
        ? `Check ${state} WCD / public portal for PIO & office directory`
        : 'Confirm your State/UT WCD PIO directory (unlisted state)',
      authorityLevel: primaryStatePortal ? 'state' : 'central',
      status: primaryStatePortal ? 'available' : 'unavailable_state_specific',
      note: primaryStatePortal
        ? `Verify block/district office designations via ${primaryStatePortal.source.title}.`
        : `No verified state-specific portal exists in this catalog for "${state || 'selected state'}". Confirm the State WCD directory via MWCD.`,
      record: primaryStatePortal || findById('AWC-IN-MWCD-001'),
    });
    steps.push({
      step: 3,
      stage: 'Central RTI Online (strictly for Central MWCD policy or aggregate data)',
      authorityLevel: 'central',
      status: 'available',
      note: 'Use rtionline.gov.in only when seeking records held directly by a Central ministry.',
      record: findById('AWC-IN-RTI-006'),
    });
    return {
      issueType,
      state,
      hasStateSpecificPortal: Boolean(primaryStatePortal),
      unavailableNotice: primaryStatePortal
        ? null
        : `No verified state-specific WCD/grievance portal exists yet for "${state}". Falling back to Central MWCD/NFSA guidance instead of guessing a state URL.`,
      steps,
    };
  }

  // 1. Institutional tier
  steps.push({
    step: 1,
    stage: isFollowUp
      ? 'Organize existing centre notice, date, or acknowledgement privately'
      : 'Check notice board, menu, and session schedule at the Anganwadi Centre',
    authorityLevel: 'institutional',
    status: 'partial',
    note: isFollowUp
      ? 'Keep prior reference numbers and dates privately; never upload child health records or personal identifiers.'
      : 'Confirm one service on one date with the Anganwadi worker and posted centre notice before raising a concern.',
    record: findById('AWC-IN-INST-008'),
  });

  // 2. Public health / Poshan context when relevant
  if (isHealthConvergence) {
    steps.push({
      step: steps.length + 1,
      stage: 'Confirm VHSND / clinical session with local public health team (ANM / ASHA / PHC)',
      authorityLevel: 'central',
      status: 'partial',
      note: 'Immunisation, health check-ups, and clinical referrals converge with the Health Department and cannot be verified solely from centre timings.',
      record: findById('AWC-IN-NHM-004'),
    });
  }

  // 3. Municipal / Gram Panchayat / VHSNC tier
  steps.push({
    step: steps.length + 1,
    stage: 'Notify Gram Panchayat / Urban Ward VHSNC or Mahila Arogya Samiti (facility/WASH gaps)',
    authorityLevel: 'municipal',
    status: 'missing',
    note: 'Local Panchayat/ward health & nutrition committee rosters are not stored centrally and are marked missing; enquire at the Gram Panchayat or municipal ward office without publishing personal identities.',
    record: findById('AWC-IN-MUN-009'),
  });

  // 4. District / Block tier (Supervisor -> CDPO -> DPO)
  steps.push({
    step: steps.length + 1,
    stage: 'Escalate to Sector Supervisor (Mukhya Sevika), Block CDPO, or District Programme Officer',
    authorityLevel: 'district',
    status: 'missing',
    note: 'Block CDPO and DPO office contact details vary across districts and are marked missing; verify the official designation on your State WCD portal.',
    record: findById('AWC-IN-DIST-010'),
  });

  // 5. State / UT WCD & Grievance Portal tier
  if (stateDeptPortal) {
    steps.push({
      step: steps.length + 1,
      stage: `Check ${state} WCD departmental directory & scheme notices`,
      authorityLevel: 'state',
      status: 'available',
      note: `Confirm district/block ICDS unit details via ${stateDeptPortal.source.title}.`,
      record: stateDeptPortal,
    });
  }

  steps.push({
    step: steps.length + 1,
    stage: primaryStatePortal
      ? `Submit or track administrative concern on ${state} official channel`
      : 'State/UT WCD channel unavailable in catalog — verify via MWCD / NFSA',
    authorityLevel: primaryStatePortal ? 'state' : 'central',
    status: primaryStatePortal ? 'available' : 'unavailable_state_specific',
    note: primaryStatePortal
      ? `Direct state portal/helpline mapped for ${state}. Confirm departmental routing to WCD/ICDS before submitting externally.`
      : `No verified state-specific portal record exists yet for "${state || 'selected state'}". Confirm the State WCD grievance portal directly via MWCD/NFSA instead of using another state’s channel.`,
    record: primaryStatePortal || findById('AWC-IN-MWCD-001'),
  });

  // 6. Central NFSA / CPGRAMS escalation & boundary clarification
  steps.push({
    step: steps.length + 1,
    stage: 'Review NFSA nutritional support framework & state grievance structure',
    authorityLevel: 'central',
    status: 'available',
    note: 'NFSA 2013 sets national nutrition/grievance principles; state rules determine district DGRO and State Food Commission procedures.',
    record: findById('AWC-IN-NFSA-003'),
  });

  steps.push({
    step: steps.length + 1,
    stage: 'Central escalation for unresolved administrative grievances (CPGRAMS)',
    authorityLevel: 'central',
    status: 'available',
    note: 'Attach prior CDPO/DPO/State portal reference details if unresolved; CPGRAMS excludes RTI and court matters.',
    record: findById('AWC-IN-CPGR-005'),
  });

  if (issueType === 'informal_fee_or_refusal' || issueType === 'centre_closure_or_staff_absence') {
    steps.push({
      step: steps.length + 1,
      stage: 'Helpline & Child-Rights Scope Check (1098/181 vs State administrative helplines)',
      authorityLevel: 'central',
      status: 'conflicting',
      note: 'Do not confuse emergency distress helplines (1098/181) or NCPCR with routine ration scheduling; confirm your State administrative grievance helpline.',
      record: findById('AWC-IN-HELP-011'),
    });
  }

  return {
    issueType,
    state,
    hasStateSpecificPortal: Boolean(primaryStatePortal),
    unavailableNotice: primaryStatePortal
      ? null
      : `No verified state-specific portal record exists yet for "${state}". Falling back to Central MWCD and NFSA guidance.`,
    steps,
  };
}

/**
 * Generates a neutral, non-adjudicative reported observation from user inputs.
 * Clearly distinguishes user-entered observations from verified findings.
 */
export function evaluateAnganwadiObservation(input = {}) {
  const issueType = ANGANWADI_ISSUE_TYPES.includes(input.issueType)
    ? input.issueType
    : 'not_selected';
  const beneficiaryGroup = BENEFICIARY_GROUP_LABELS[input.beneficiaryGroup]
    ? input.beneficiaryGroup
    : 'unsure';
  const scheduleSource = SCHEDULE_OBSERVATION_SOURCE_LABELS[input.scheduleSource]
    ? input.scheduleSource
    : 'not_checked';
  const observedStatus = CENTRE_SERVICE_STATUS_LABELS[input.observedStatus]
    ? input.observedStatus
    : 'unknown';
  const centreAccount = CENTRE_SERVICE_STATUS_LABELS[input.centreAccount]
    ? input.centreAccount
    : 'unknown';

  const observations = [];
  const caveats = [PRIVACY_AND_BOUNDARY_NOTICES.neutralObservation];
  const flags = {
    scheduleUnconfirmed:
      scheduleSource === 'not_checked' || scheduleSource === 'community_observation',
    accountsDiffer:
      observedStatus !== 'unknown' &&
      centreAccount !== 'unknown' &&
      observedStatus !== centreAccount,
    conflictingNotices: scheduleSource === 'conflicting_notices',
    healthConvergenceRequired:
      issueType === 'vhsnd_immunisation_referral_gap' ||
      issueType === 'growth_monitoring_scale_fault',
    washOrInfrastructureGap: issueType === 'drinking_water_or_toilet_deficit',
    grievanceHistoryOnly: issueType === 'grievance_acknowledgement_or_response',
  };

  if (issueType === 'not_selected') {
    observations.push(
      'Select an Anganwadi service or facility concern above to generate structured preparation observations.'
    );
  } else {
    observations.push(
      `Reported observation category: ${ANGANWADI_ISSUE_LABELS[issueType]}. Beneficiary context: ${BENEFICIARY_GROUP_LABELS[beneficiaryGroup]}.`
    );
  }

  if (observedStatus !== 'unknown') {
    observations.push(
      `User-reported centre status on observation date: ${CENTRE_SERVICE_STATUS_LABELS[observedStatus]} (source: ${SCHEDULE_OBSERVATION_SOURCE_LABELS[scheduleSource]}).`
    );
  }

  if (flags.scheduleUnconfirmed && issueType !== 'not_selected') {
    caveats.push(
      'Confirm the official posted schedule at the centre or with the Sector Supervisor/CDPO before concluding a missed distribution or closure.'
    );
  }

  if (flags.accountsDiffer) {
    observations.push(
      `Reported observation differs from the centre’s stated account (${CENTRE_SERVICE_STATUS_LABELS[centreAccount]}). Seek neutral clarification rather than assigning blame.`
    );
  }

  if (flags.conflictingNotices) {
    caveats.push(
      'Conflicting schedules or notices were noted. Ask the Supervisor or CDPO which notice currently applies.'
    );
  }

  if (flags.healthConvergenceRequired) {
    caveats.push(
      'Growth monitoring, immunisation, and health referrals involve joint public-health coordination (ANM/ASHA/PHC); verify session dates with the local health team.'
    );
  }

  if (flags.washOrInfrastructureGap) {
    caveats.push(
      'Drinking water and child-friendly toilet maintenance may involve both ICDS and Gram Panchayat / municipal ward sanitation authorities.'
    );
  }

  if (flags.grievanceHistoryOnly) {
    observations.push(
      'Preparation note: record external acknowledgements or responses privately and verify status directly on the official portal.'
    );
  }

  return {
    classification: 'reported_observation',
    classificationLabel: 'Reported observation (not a verified finding)',
    issueType,
    beneficiaryGroup,
    scheduleSource,
    observedStatus,
    centreAccount,
    flags,
    observations,
    caveats,
  };
}

/**
 * Validates a user-entered process chronology entry (non-identifying, date-bounded).
 */
export function validateAnganwadiProcessEvent(
  input,
  { existingEvents = [], referenceDate = new Date() } = {}
) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: ['Timeline entry must be an object.'] };
  }
  if (!ANGANWADI_PROCESS_STAGES.includes(input.stage)) {
    errors.push('Choose a supported process stage.');
  }
  if (!ANGANWADI_PROCESS_ACTORS.includes(input.actor)) {
    errors.push('Choose a supported office or role category (do not enter personal names).');
  }
  const eventDate = parseIsoDateStrict(input.date);
  if (!eventDate) {
    errors.push('Enter a valid event date (YYYY-MM-DD).');
  } else {
    const now = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
    if (!Number.isFinite(now.getTime())) {
      errors.push('Reference date unavailable for validation.');
    } else {
      const todayIndia = new Date(now.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
      if (input.date > todayIndia) errors.push('Event date cannot be in the future.');
    }
  }

  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > ANGANWADI_PROCESS_EVENT_LIMITS.maxNoteCharacters) {
    errors.push(`Timeline note must be ${ANGANWADI_PROCESS_EVENT_LIMITS.maxNoteCharacters} characters or fewer.`);
  }
  if (scanForSensitiveInput(note).hasSensitiveData) {
    errors.push(
      'Remove personal identifiers, phone numbers, Aadhaar, OTPs, and child-level health values from the timeline note.'
    );
  }

  const relatedEventId = typeof input.relatedEventId === 'string' ? input.relatedEventId : '';
  if (relatedEventId) {
    const related = Array.isArray(existingEvents)
      ? existingEvents.find((event) => event?.id === relatedEventId)
      : null;
    if (!related) {
      errors.push('Related earlier timeline entry was not found.');
    } else {
      const relatedDate = parseIsoDateStrict(related.date);
      if (relatedDate && eventDate && relatedDate.getTime() > eventDate.getTime()) {
        errors.push('A timeline entry can only link to an earlier or same-day event.');
      }
    }
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    event: {
      id: `awc-event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: input.date,
      stage: input.stage,
      actor: input.actor,
      note: sanitizePlainText(note, {
        max: ANGANWADI_PROCESS_EVENT_LIMITS.maxNoteCharacters,
        multiline: false,
      }),
      relatedEventId: relatedEventId || null,
      provenance: 'user_entered_unverified',
    },
  };
}

export function sortAnganwadiProcessEvents(events = []) {
  return (Array.isArray(events) ? events : []).slice().sort(
    (a, b) =>
      String(a?.date || '').localeCompare(String(b?.date || '')) ||
      String(a?.id || '').localeCompare(String(b?.id || ''))
  );
}

export function addAnganwadiProcessEvent(events = [], input, options = {}) {
  const prior = Array.isArray(events) ? events : [];
  if (prior.length >= ANGANWADI_PROCESS_EVENT_LIMITS.maxEntries) {
    return {
      valid: false,
      duplicate: false,
      events: prior,
      errors: [`Timeline is limited to ${ANGANWADI_PROCESS_EVENT_LIMITS.maxEntries} entries.`],
    };
  }
  const result = validateAnganwadiProcessEvent(input, { ...options, existingEvents: prior });
  if (!result.valid) return { ...result, duplicate: false, events: prior };
  const candidate = result.event;
  const duplicate = prior.some(
    (event) =>
      event?.date === candidate.date &&
      event?.stage === candidate.stage &&
      event?.actor === candidate.actor &&
      (typeof event?.note === 'string' ? event.note : '').trim().toLowerCase() ===
        candidate.note.toLowerCase() &&
      (event?.relatedEventId || null) === candidate.relatedEventId
  );
  if (duplicate) {
    return {
      valid: false,
      duplicate: true,
      events: sortAnganwadiProcessEvents(prior),
      errors: ['This timeline entry already exists.'],
    };
  }
  return {
    valid: true,
    duplicate: false,
    event: candidate,
    errors: [],
    events: sortAnganwadiProcessEvents([...prior, candidate]),
  };
}

/**
 * Validates file metadata before magic-byte and canvas inspection.
 */
export function validateEvidenceMetadata(fileInfo = {}) {
  const errors = [];
  const name = sanitizePlainText(fileInfo.name || '', { max: 180, multiline: false });
  const type = String(fileInfo.type || '').toLowerCase().trim();
  const size = Number(fileInfo.size);

  if (!name) errors.push('File name is missing.');
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? name.slice(dotIdx).toLowerCase() : '';
  if (!EVIDENCE_POLICY.allowedExtensions.includes(ext)) {
    errors.push(
      `Unsupported file extension "${ext || 'none'}". Allowed: ${EVIDENCE_POLICY.allowedExtensions.join(', ')}.`
    );
  }
  if (!EVIDENCE_POLICY.allowedMimeTypes.includes(type)) {
    errors.push(`Unsupported MIME type "${type || 'unknown'}". Allowed: JPEG, PNG, WebP, or PDF.`);
  }
  if (!Number.isFinite(size) || size <= 0) {
    errors.push('File appears empty or has an invalid size.');
  } else if (size > EVIDENCE_POLICY.maxFileBytes) {
    errors.push(
      `File exceeds the ${Math.round(EVIDENCE_POLICY.maxFileBytes / (1024 * 1024))} MB safety limit.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitizedName: name,
    extension: ext,
    mimeType: type,
  };
}

/**
 * Zero-PII validation for public source corrections AND automated classification appeals.
 */
export function validateCorrectionPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: ['Payload must be a JSON object.'] };
  }
  const submissionKind = payload.submissionKind
    ? sanitizePlainText(payload.submissionKind, { max: 40, multiline: false })
    : 'source_correction';
  const appealTarget = payload.appealTarget
    ? sanitizePlainText(payload.appealTarget, { max: 60, multiline: false })
    : null;

  const isAppeal = submissionKind === 'classification_appeal';
  const rawRecordId = sanitizePlainText(payload.recordId || '', { max: 40, multiline: false });
  const recordId = isAppeal && !rawRecordId ? 'CASE-CLASSIFICATION' : rawRecordId;
  const reason = sanitizePlainText(payload.reason || '', { max: 60, multiline: false });
  const note = sanitizePlainText(payload.note || '', { max: 400, multiline: true });
  const suggestedUrl = sanitizePlainText(payload.suggestedUrl || '', { max: 300, multiline: false });

  if (!SUBMISSION_KINDS.includes(submissionKind)) {
    errors.push(`submissionKind must be one of: ${SUBMISSION_KINDS.join(', ')}.`);
  }
  if (isAppeal) {
    if (appealTarget && !APPEAL_TARGETS.includes(appealTarget)) {
      errors.push(`appealTarget must be one of: ${APPEAL_TARGETS.join(', ')}.`);
    }
    if (recordId !== 'CASE-CLASSIFICATION' && !RECORD_ID_REGEX.test(recordId)) {
      errors.push('recordId for an appeal must be CASE-CLASSIFICATION or a valid catalog ID.');
    }
  } else if (!RECORD_ID_REGEX.test(recordId)) {
    errors.push('Valid recordId is required (e.g., AWC-IN-MWCD-001).');
  }

  if (!CORRECTION_REASONS.includes(reason)) {
    errors.push(`reason must be one of: ${CORRECTION_REASONS.join(', ')}.`);
  }
  if (note.length < 10) {
    errors.push('note must explain the error or appeal in at least 10 characters.');
  }
  if (suggestedUrl && !isValidHttpsUrl(suggestedUrl)) {
    errors.push('suggestedUrl, when provided, must be a valid HTTPS URL.');
  }
  const piiNote = scanForSensitiveInput(note);
  if (piiNote.hasSensitiveData) {
    errors.push(
      `Remove personal or child-health details before submitting (${piiNote.findings.map((f) => f.label).join('; ')}).`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      submissionKind,
      appealTarget: isAppeal ? appealTarget || 'service_observation_summary' : null,
      recordId,
      reason,
      note,
      suggestedUrl: suggestedUrl || null,
    },
  };
}

/**
 * Server-side maintainer state transition & field-diff validator with optimistic concurrency.
 */
export function validateReviewTransition({
  record,
  currentReview = null,
  action,
  reason,
  expectedRevision,
  isJurisdictionAllowed = true,
  correctedFields = null,
  now = new Date(),
} = {}) {
  const errors = [];
  if (!record) return { valid: false, status: 404, errors: ['Catalog record not found.'] };
  if (!isJurisdictionAllowed) {
    return { valid: false, status: 403, errors: ['Reviewer jurisdiction scope does not cover this record.'] };
  }
  if (!REVIEW_ACTIONS.includes(action)) {
    errors.push(`action must be one of: ${REVIEW_ACTIONS.join(', ')}.`);
  }
  const cleanReason = sanitizePlainText(reason || '', { max: 400, multiline: true });
  if (cleanReason.length < 5) {
    errors.push('A review reason of at least 5 characters is required for audit attribution.');
  }
  if (scanForSensitiveInput(cleanReason).hasSensitiveData) {
    errors.push('Review reason must not include personal or child-health data.');
  }

  const currentRevision = Number.isInteger(currentReview?.revision) ? currentReview.revision : 0;
  if (expectedRevision !== undefined && expectedRevision !== null && Number(expectedRevision) !== currentRevision) {
    return {
      valid: false,
      status: 409,
      errors: [`Revision mismatch: expected ${expectedRevision}, current is ${currentRevision}. Reload and retry.`],
    };
  }

  const sanitizedFields = {};
  const changes = [];
  const previousStatus = currentReview?.status || record.verificationStatus;

  if (correctedFields && typeof correctedFields === 'object' && !Array.isArray(correctedFields)) {
    if (correctedFields.url !== undefined) {
      const nextUrl = sanitizePlainText(correctedFields.url, { max: 300, multiline: false });
      if (!isValidHttpsUrl(nextUrl)) {
        errors.push('correctedFields.url must be a valid HTTPS URL.');
      } else {
        const beforeUrl = currentReview?.url || record.source?.url;
        sanitizedFields.url = nextUrl;
        if (nextUrl !== beforeUrl) changes.push({ field: 'url', before: beforeUrl, after: nextUrl });
      }
    }
    for (const key of ['officialRequirement', 'explanatoryTip', 'maintainerNote', 'limitationNotice']) {
      if (correctedFields[key] !== undefined) {
        const nextVal = sanitizePlainText(correctedFields[key], { max: 1200, multiline: true });
        if (nextVal.length < 5) {
          errors.push(`correctedFields.${key} must be at least 5 characters when supplied.`);
        } else if (scanForSensitiveInput(nextVal).hasSensitiveData) {
          errors.push(`correctedFields.${key} must not contain personal data.`);
        } else {
          const beforeVal = currentReview?.[key] || record[key];
          sanitizedFields[key] = nextVal;
          if (nextVal !== beforeVal) changes.push({ field: key, before: beforeVal, after: nextVal });
        }
      }
    }
  }

  if (errors.length > 0) return { valid: false, status: 400, errors };

  const statusMap = {
    approve: 'verified',
    correct: 'conflicting',
    retire: 'retired',
    reopen: 'unverified',
  };
  const nextStatus = statusMap[action];
  if (nextStatus !== previousStatus) {
    changes.unshift({ field: 'status', before: previousStatus, after: nextStatus });
  }

  const nowDate = now instanceof Date ? now : new Date(now);
  const nextVerifiedDate =
    action === 'approve'
      ? nowDate.toISOString().slice(0, 10)
      : currentReview?.lastVerifiedDate || record.source.lastVerifiedDate;

  return {
    valid: true,
    status: 200,
    nextStatus,
    nextRevision: currentRevision + 1,
    cleanReason,
    correctedFields: sanitizedFields,
    changes,
    nextVerifiedDate,
  };
}

/**
 * Validates maintainer resolution of a public correction request or classification appeal.
 */
export function validateCorrectionResolution({ resolution, reason } = {}) {
  const errors = [];
  if (!CORRECTION_RESOLUTIONS.includes(resolution)) {
    errors.push(`resolution must be one of: ${CORRECTION_RESOLUTIONS.join(', ')}.`);
  }
  const cleanReason = sanitizePlainText(reason || '', { max: 400, multiline: true });
  if (cleanReason.length < 5) {
    errors.push('A resolution reason of at least 5 characters is required.');
  }
  if (scanForSensitiveInput(cleanReason).hasSensitiveData) {
    errors.push('Resolution reason must not contain personal data.');
  }
  return { valid: errors.length === 0, errors, cleanReason };
}

/**
 * Generates an editable, neutral plain-text summary preserving source context.
 */
export function generateAnganwadiSummary({
  caseForm = {},
  observation = null,
  authorityMap = null,
  checklistItems = [],
  checkedIds = {},
  evidenceItems = [],
  processEvents = caseForm.processEvents || [],
  generatedAt = new Date().toISOString().slice(0, 10),
} = {}) {
  const clean = (v) => sanitizePlainText(v || '', { max: 500, multiline: true });
  const issueLabel = ANGANWADI_ISSUE_LABELS[caseForm.issueType] || caseForm.issueType || 'Not specified';
  const groupLabel = BENEFICIARY_GROUP_LABELS[caseForm.beneficiaryGroup] || 'Not specified';
  const sourceLabel = SCHEDULE_OBSERVATION_SOURCE_LABELS[caseForm.scheduleSource] || 'Not specified';
  const observedLabel = CENTRE_SERVICE_STATUS_LABELS[caseForm.observedStatus] || 'Not specified';
  const accountLabel = CENTRE_SERVICE_STATUS_LABELS[caseForm.centreAccount] || 'Not specified';

  const lines = [
    'ANGANWADI SERVICE DELIVERY & NUTRITION SUPPLY — PREPARATION SUMMARY',
    `Prepared on: ${generatedAt}`,
    'Classification: REPORTED OBSERVATION (NOT AN INDEPENDENTLY VERIFIED FINDING)',
    '',
    'IMPORTANT BOUNDARY & PRIVACY NOTICE',
    `- ${PRIVACY_AND_BOUNDARY_NOTICES.nonSubmission}`,
    `- ${PRIVACY_AND_BOUNDARY_NOTICES.neutralObservation}`,
    `- ${PRIVACY_AND_BOUNDARY_NOTICES.noSensitiveData}`,
    '',
    '1. ISSUE, DATES & LOCALITY CONTEXT',
    `- Issue category: ${issueLabel}`,
    `- State / UT: ${clean(caseForm.state) || 'Not specified'}`,
    `- Block / ICDS Project / Ward (non-identifying): ${clean(caseForm.blockOrWard) || 'Not provided'}`,
    `- Beneficiary scope: ${groupLabel}`,
    `- Observation date: ${clean(caseForm.observationDate) || 'Not provided'}`,
    `- Scheduled / expected date: ${clean(caseForm.scheduledDate) || 'Not provided'}`,
    `- Follow-up target date: ${clean(caseForm.followUpDate) || 'Not provided'}`,
    `- Schedule reference source: ${sourceLabel}`,
    `- Observed centre status: ${observedLabel}`,
    `- Centre’s stated account: ${accountLabel}`,
    `- Supply / facility detail (non-identifying): ${clean(caseForm.supplyNote) || 'None entered'}`,
  ];

  if (observation) {
    lines.push('', '2. REPORTED OBSERVATIONS & CAVEATS');
    for (const obs of observation.observations || []) lines.push(`- ${obs}`);
    for (const cav of observation.caveats || []) lines.push(`- Note: ${cav}`);
  }

  lines.push('', '3. USER-ENTERED PROCESS HISTORY (NOT INDEPENDENTLY VERIFIED)');
  const events = sortAnganwadiProcessEvents(processEvents);
  if (events.length === 0) {
    lines.push('- No process events recorded.');
  } else {
    for (const ev of events) {
      const stage = ANGANWADI_PROCESS_STAGE_LABELS[ev?.stage] || 'Process step';
      const actor = ANGANWADI_PROCESS_ACTOR_LABELS[ev?.actor] || 'Authority / note';
      lines.push(
        `- ${clean(ev?.date) || 'Date not recorded'} · ${stage} · ${actor} · User-entered, not independently verified${ev?.relatedEventId ? ` · Related: ${clean(ev.relatedEventId)}` : ''}`
      );
      if (clean(ev?.note)) lines.push(`  Note: ${clean(ev.note)}`);
    }
  }

  lines.push('', '4. EVIDENCE INVENTORY (METADATA ONLY — FILES STAY IN BROWSER)');
  if (evidenceItems.length === 0) {
    lines.push('- No local evidence files attached in this session.');
  } else {
    for (const item of evidenceItems) {
      const stripNote = item.metadataStripped
        ? 'EXIF stripped locally (visible pixels remain)'
        : 'Metadata NOT stripped (review manually before sharing)';
      lines.push(`- ${clean(item.name)} | ${item.mimeType} | ${item.sizeLabel || `${item.size} B`} | ${stripNote}`);
    }
  }

  lines.push('', '5. PREPARATION CHECKLIST');
  for (const item of checklistItems) {
    const mark = checkedIds[item.id] ? '[x]' : '[ ]';
    lines.push(`${mark} [${item.group}] ${item.label}`);
  }

  lines.push('', '6. OFFICIAL AUTHORITIES & SOURCE PROVENANCE (LEAVES CIVIC HELP SETU)');
  const steps = authorityMap?.steps || [];
  if (steps.length === 0) {
    lines.push('- No authority mapping generated yet.');
  } else {
    for (const step of steps) {
      const rec = step.record;
      if (!rec) continue;
      lines.push(
        `Step ${step.step}: ${step.stage} [${AUTHORITY_LEVEL_LABELS[step.authorityLevel] || step.authorityLevel}]`,
        `  Record ID: ${rec.id} | Status: ${rec.verificationStatus} | Freshness: ${rec.freshness?.freshnessState || 'unknown'}`,
        `  Source: ${rec.source?.title} — ${rec.source?.issuingAuthority}`,
        `  Jurisdiction: ${rec.source?.jurisdiction} | Published: ${rec.source?.publicationDate || 'Not stated in source record'} | Last verified: ${rec.source?.lastVerifiedDate || 'Unknown'}`,
        `  Official URL (leaves Civic Help Setu): ${rec.source?.url}`,
        `  Note: ${step.note}`
      );
    }
  }

  if (clean(caseForm.userNotes)) {
    lines.push('', '7. USER NOTES (REPORTED — VERIFY REDACTION BEFORE SHARING)', clean(caseForm.userNotes));
  }

  return lines.join('\n');
}

/**
 * Pure, Node-ESM-safe domain engine for the Road Excavation Permit and
 * Post-Work Restoration Compliance Tracker (#4295, extending #4315 and reusing
 * `assessRoadCutSafetyRisk` from `upRoadCutService.js` for non-binding hazard cues).
 *
 * Shared between the React tracker workspace and the Vercel serverless API handler.
 * All relative imports carry explicit `.js` extensions for Node ESM runtime compatibility.
 */

import {
  APPEAL_TARGETS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  BARRIER_LABELS,
  COMPLETION_RECORD_LABELS,
  CORRECTION_REASONS,
  CORRECTION_RESOLUTIONS,
  EVIDENCE_POLICY,
  FOLLOWUP_LIMITS,
  FRESHNESS_MAX_AGE_DAYS,
  FRESHNESS_TIERS,
  PERMIT_SOURCE_LABELS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  REVIEW_ACTIONS,
  ROAD_EXCAVATION_ISSUE_LABELS,
  ROAD_EXCAVATION_SCHEMA_VERSION,
  ROAD_OWNER_LABELS,
  ROAD_OWNER_OPTIONS,
  SORT_OPTIONS,
  STRETCH_MATCH_LABELS,
  SUBMISSION_KINDS,
  SURFACE_LABELS,
  UTILITY_LABELS,
  VERIFICATION_STATUSES,
  WORK_STAGE_LABELS,
} from '../constants/roadExcavationTracker.js';
import { ROAD_EXCAVATION_SOURCE_CATALOG } from '../data/roadExcavationCatalog.js';
import { sanitizePlainText, safeHttpUrl } from '../utils/safeContent.js';
import { assessRoadCutSafetyRisk } from './upRoadCutService.js';

const RECORD_ID_REGEX = /^REX-[A-Z0-9]{2,6}-[A-Z0-9]{2,12}-\d{3}$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const AUTHORITY_ORDER = Object.freeze({
  municipal: 0,
  district: 1,
  state: 2,
  central: 3,
  institutional: 4,
});

const SENSITIVE_PATTERNS = Object.freeze([
  {
    type: 'aadhaar',
    label: '12-digit number (possible Aadhaar or personal ID)',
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
    type: 'bank_or_account',
    label: 'Long numeric sequence (possible account or payment reference)',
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
  trench: ['excavation', 'road cut', 'digging', 'barricade', 'reinstatement'],
  excavation: ['trench', 'road cut', 'permit', 'digging', 'restoration'],
  barricade: ['barrier', 'warning', 'safety', 'night', 'pedestrian', 'cones'],
  barrier: ['barricade', 'safety', 'open trench', 'unlit'],
  restoration: ['reinstatement', 'resurfacing', 'completion', 'certificate', 'patch'],
  reinstatement: ['restoration', 'resurfacing', 'completion', 'trench'],
  pothole: ['uneven', 'settled', 'surface', 'patch', 'restoration'],
  mumbai: ['bmc', 'mcgm', 'maharashtra', '1916'],
  chennai: ['gcc', 'tamil nadu', '1913', 'pgr'],
  delhi: ['mcd', 'pgms', 'pwd'],
  bengaluru: ['bbmp', 'ipgrs', 'karnataka'],
  lucknow: ['jansunwai', 'uttar pradesh', '1533'],
  highway: ['morth', 'nhai', 'central'],
  campus: ['institutional', 'estate', 'facilities'],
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
  return {
    hasSensitive: hits.length > 0,
    hits,
  };
}

/**
 * Validates one source catalog record at ingestion time.
 */
export function validateSourceRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: ['Record must be an object.'] };
  }

  if (record.schemaVersion !== ROAD_EXCAVATION_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion "${record.schemaVersion}"; expected "${ROAD_EXCAVATION_SCHEMA_VERSION}".`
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
  if (!j || typeof j !== 'object' || !AUTHORITY_LEVELS.includes(j.scope) || !String(j.state || '').trim()) {
    errors.push('jurisdiction.scope and jurisdiction.state are required.');
  } else if (j.scope !== record.authorityLevel) {
    errors.push('jurisdiction.scope must match authorityLevel.');
  }

  const src = record.source;
  if (!src || typeof src !== 'object') {
    errors.push('source object is required.');
  } else {
    for (const key of ['title', 'issuingAuthority', 'jurisdiction']) {
      if (typeof src[key] !== 'string' || !src[key].trim()) {
        errors.push(`source.${key} is required.`);
      }
    }
    const urlCheck = normalizeUrlOrNull(src.url);
    if (!urlCheck.ok) {
      errors.push('source.url must be a valid HTTPS URL without embedded credentials (or null when unavailable).');
    } else if (!urlCheck.url && record.verificationStatus === 'verified') {
      errors.push('Verified records must include an HTTPS source.url.');
    }

    if (src.publicationDate !== null && src.publicationDate !== undefined && !isValidIsoDate(src.publicationDate)) {
      errors.push(`Invalid source.publicationDate "${src.publicationDate}".`);
    }
    if (src.effectiveDate !== null && src.effectiveDate !== undefined && !isValidIsoDate(src.effectiveDate)) {
      errors.push(`Invalid source.effectiveDate "${src.effectiveDate}".`);
    }
    if (!isValidIsoDate(src.lastVerifiedDate)) {
      errors.push(`Invalid source.lastVerifiedDate "${src.lastVerifiedDate}".`);
    } else if (src.publicationDate && isValidIsoDate(src.publicationDate) && src.publicationDate > src.lastVerifiedDate) {
      errors.push('source.publicationDate cannot be later than source.lastVerifiedDate.');
    }
  }

  for (const field of ['officialRequirement', 'explanatoryTip', 'maintainerNote', 'limitationNotice']) {
    if (typeof record[field] !== 'string' || !record[field].trim()) {
      errors.push(`${field} is required.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Evaluates source freshness against configurable review intervals and blocks
 * stale, future-dated, missing, conflicting, or unsupported records from
 * appearing as current verified facts.
 */
export function evaluateRecordFreshness(
  record,
  { referenceDate = new Date(), freshnessMaxAgeDays = FRESHNESS_MAX_AGE_DAYS } = {}
) {
  const refDay = toDayUtc(referenceDate);
  const maxAgeDays =
    Number.isInteger(record?.reviewIntervalDays) && record.reviewIntervalDays > 0
      ? record.reviewIntervalDays
      : freshnessMaxAgeDays[record?.freshnessTier] ?? FRESHNESS_MAX_AGE_DAYS.permit_procedure_sop;

  const verifiedDt = parseStrictIsoDate(record?.source?.lastVerifiedDate);
  if (!verifiedDt) {
    return {
      freshnessState: 'invalid_date',
      isStale: true,
      daysSinceVerified: null,
      maxAgeDays,
      canPresentAsCurrentVerified: false,
      bannerMessage: 'Verification date is missing or invalid; treat as unverified.',
    };
  }

  const diffDays = Math.floor((refDay.getTime() - verifiedDt.getTime()) / MS_PER_DAY);
  if (diffDays < 0) {
    return {
      freshnessState: 'future_dated',
      isStale: true,
      daysSinceVerified: diffDays,
      maxAgeDays,
      canPresentAsCurrentVerified: false,
      bannerMessage: 'Verification date is ahead of today; treat as unverified.',
    };
  }

  const status = record?.verificationStatus;
  if (status === 'retired') {
    return {
      freshnessState: 'retired',
      isStale: false,
      daysSinceVerified: diffDays,
      maxAgeDays,
      canPresentAsCurrentVerified: false,
      bannerMessage: 'Retired record kept only for historical audit traceability.',
    };
  }

  const isStale = diffDays > maxAgeDays;
  if (isStale) {
    return {
      freshnessState: 'stale',
      isStale: true,
      daysSinceVerified: diffDays,
      maxAgeDays,
      canPresentAsCurrentVerified: false,
      bannerMessage: `Stale (${diffDays}d since check; ${maxAgeDays}d policy). Confirm directly on the official portal before relying on deadlines or contacts.`,
    };
  }

  const nonCurrentStatuses = ['unverified', 'conflicting', 'missing', 'unsupported'];
  const canVerify = status === 'verified' && Boolean(record?.source?.url);

  if (nonCurrentStatuses.includes(status)) {
    return {
      freshnessState: status,
      isStale: false,
      daysSinceVerified: diffDays,
      maxAgeDays,
      canPresentAsCurrentVerified: false,
      bannerMessage: `Not a current verified fact (${status}). Confirm directly with the responsible road authority.`,
    };
  }

  return {
    freshnessState: status === 'partial' ? 'partial' : 'fresh',
    isStale: false,
    daysSinceVerified: diffDays,
    maxAgeDays,
    canPresentAsCurrentVerified: canVerify,
    bannerMessage:
      status === 'partial'
        ? 'Partial coverage: official link verified, local ward/permit details must be confirmed directly.'
        : `Verified within ${maxAgeDays}-day review policy (${diffDays}d ago).`,
  };
}

/**
 * Ingests and deduplicates a batch of source records. Identical duplicates are
 * collapsed cleanly; conflicting records sharing the same ID fail validation.
 */
export function importRoadExcavationSourceBatch(existing = [], incoming = []) {
  const byId = new Map();
  const duplicateSkipped = [];
  const rejected = [];

  const absorb = (list) => {
    for (const raw of list || []) {
      const check = validateSourceRecord(raw);
      if (!check.valid) {
        rejected.push({ id: raw?.id || 'unknown', errors: check.errors });
        continue;
      }
      const prev = byId.get(raw.id);
      if (prev) {
        if (JSON.stringify(prev) === JSON.stringify(raw)) {
          duplicateSkipped.push(raw.id);
          continue;
        }
        rejected.push({
          id: raw.id,
          errors: [`Conflicting duplicate entry detected for id "${raw.id}".`],
        });
        continue;
      }
      byId.set(raw.id, raw);
    }
  };

  absorb(existing);
  absorb(incoming);

  return {
    ok: rejected.length === 0,
    records: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id, 'en')),
    duplicateSkipped,
    rejected,
  };
}

/**
 * Merges static authoritative catalog with live maintainer review overlays and
 * evaluates freshness on every record without mutating source objects.
 */
export function getRoadExcavationCatalog({
  records = ROAD_EXCAVATION_SOURCE_CATALOG,
  reviewOverlays = {},
  referenceDate = new Date(),
  freshnessMaxAgeDays = FRESHNESS_MAX_AGE_DAYS,
  includeRetired = false,
} = {}) {
  const result = [];

  for (const base of records) {
    const overlay = reviewOverlays?.[base.id] || null;
    const effectiveStatus = overlay?.statusOverride || base.verificationStatus;
    if (!includeRetired && effectiveStatus === 'retired') continue;

    const merged = {
      ...base,
      recordVersion: overlay?.recordVersion || base.recordVersion,
      verificationStatus: effectiveStatus,
      officialRequirement: overlay?.correctedRequirement || base.officialRequirement,
      source: {
        ...base.source,
        url: overlay?.correctedUrl || base.source.url,
        lastVerifiedDate:
          overlay?.correctedLastVerifiedDate || base.source.lastVerifiedDate,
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

    const freshness = evaluateRecordFreshness(merged, {
      referenceDate,
      freshnessMaxAgeDays,
    });

    result.push({
      ...merged,
      freshness,
    });
  }

  return result;
}

function expandQueryTokens(rawQuery) {
  const tokens = String(rawQuery || '')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return tokens.map((token) => ({
    token,
    variants: [token, ...(SEARCH_SYNONYMS[token] || [])],
  }));
}

function scoreRecordMatch(record, tokenGroups) {
  if (!tokenGroups.length) return { matched: true, score: 0, matchedFields: [] };
  const fieldTexts = [
    ['id', record.id],
    ['title', record.title],
    ['authority', record.source?.issuingAuthority],
    ['state', record.jurisdiction?.state],
    ['municipality', record.jurisdiction?.municipality],
    ['district', record.jurisdiction?.district],
    ['category', record.category],
    ['officialRequirement', record.officialRequirement],
    ['explanatoryTip', record.explanatoryTip],
  ];

  const matchedFields = new Set();
  let score = 0;

  for (const group of tokenGroups) {
    let groupMatched = false;
    for (const [fieldName, rawText] of fieldTexts) {
      const hay = String(rawText || '').toLowerCase();
      if (!hay) continue;
      if (hay === group.token && fieldName === 'id') {
        score += 100;
        matchedFields.add('id(exact)');
        groupMatched = true;
      } else if (group.variants.some((v) => hay.includes(v))) {
        const weight =
          fieldName === 'id'
            ? 40
            : fieldName === 'title' || fieldName === 'authority'
              ? 20
              : fieldName === 'state' || fieldName === 'municipality'
                ? 15
                : 5;
        score += weight;
        matchedFields.add(fieldName);
        groupMatched = true;
      }
    }
    if (!groupMatched) return { matched: false, score: 0, matchedFields: [] };
  }

  return { matched: true, score, matchedFields: [...matchedFields] };
}

/**
 * Deterministic multi-filter search with explicit ranking explanation.
 */
export function searchRoadExcavationRecords(
  records = [],
  {
    query = '',
    state = '',
    authorityLevel = '',
    category = '',
    recordId = '',
    verificationStatus = '',
    freshnessState = '',
    sortBy = 'relevance',
  } = {}
) {
  const safeSort = SORT_OPTIONS.includes(sortBy) ? sortBy : 'relevance';
  const tokenGroups = expandQueryTokens(query);
  const normState = String(state || '').trim().toLowerCase();
  const normRecordId = String(recordId || '').trim().toLowerCase();

  const matches = [];
  for (const rec of records) {
    if (normState && normState !== 'all') {
      const recState = String(rec.jurisdiction?.state || '').toLowerCase();
      const includesCentral = normState !== 'all-india / central' && recState === 'all-india / central';
      if (recState !== normState && !includesCentral) continue;
    }
    if (authorityLevel && rec.authorityLevel !== authorityLevel) continue;
    if (category && rec.category !== category) continue;
    if (normRecordId && !rec.id.toLowerCase().includes(normRecordId)) continue;
    if (verificationStatus && rec.verificationStatus !== verificationStatus) continue;
    if (freshnessState) {
      if (freshnessState === 'stale' && !rec.freshness?.isStale) continue;
      if (freshnessState === 'fresh' && !rec.freshness?.canPresentAsCurrentVerified) continue;
    }

    const match = scoreRecordMatch(rec, tokenGroups);
    if (!match.matched) continue;
    matches.push({ record: rec, score: match.score, matchedFields: match.matchedFields });
  }

  const compare = (a, b) => {
    if (safeSort === 'authority_tier') {
      const tierDiff =
        (AUTHORITY_ORDER[a.record.authorityLevel] ?? 9) -
        (AUTHORITY_ORDER[b.record.authorityLevel] ?? 9);
      if (tierDiff !== 0) return tierDiff;
      return a.record.id.localeCompare(b.record.id, 'en');
    }
    if (safeSort === 'last_verified_desc') {
      const dateA = a.record.source?.lastVerifiedDate || '';
      const dateB = b.record.source?.lastVerifiedDate || '';
      if (dateA !== dateB) return dateB.localeCompare(dateA, 'en');
      return a.record.id.localeCompare(b.record.id, 'en');
    }
    if (safeSort === 'record_id_asc') {
      return a.record.id.localeCompare(b.record.id, 'en');
    }
    // Default deterministic relevance ranking
    if (b.score !== a.score) return b.score - a.score;
    const verifiedDiff =
      Number(Boolean(b.record.freshness?.canPresentAsCurrentVerified)) -
      Number(Boolean(a.record.freshness?.canPresentAsCurrentVerified));
    if (verifiedDiff !== 0) return verifiedDiff;
    const tierDiff =
      (AUTHORITY_ORDER[a.record.authorityLevel] ?? 9) -
      (AUTHORITY_ORDER[b.record.authorityLevel] ?? 9);
    if (tierDiff !== 0) return tierDiff;
    return a.record.id.localeCompare(b.record.id, 'en');
  };

  matches.sort(compare);

  const rankingExplanation =
    safeSort === 'relevance'
      ? 'Ordered deterministically by: (1) query match score (exact ID -> title/authority -> state/municipality -> guidance), (2) current verified freshness, (3) authority tier (Municipal -> District -> State -> Central -> Institutional), and (4) ascending Record ID.'
      : safeSort === 'authority_tier'
        ? 'Ordered deterministically by authority tier (Municipal -> District -> State -> Central -> Institutional), then ascending Record ID.'
        : safeSort === 'last_verified_desc'
          ? 'Ordered deterministically by most recent last-verified date, then ascending Record ID.'
          : 'Ordered deterministically by ascending Record ID.';

  return {
    items: matches.map((m) => ({ ...m.record, matchedFields: m.matchedFields })),
    rankingExplanation,
    sortBy: safeSort,
  };
}

/**
 * Maps the 5-step resident workflow across Central, State, District, Municipal,
 * and Institutional responsibilities based on road owner and selected state.
 */
export function mapRoadExcavationToAuthorities(
  { state = 'Maharashtra', roadOwner = 'municipal' } = {},
  catalog = []
) {
  const safeOwner = ROAD_OWNER_OPTIONS.includes(roadOwner) ? roadOwner : 'unknown';
  const normalizedState = String(state || '').trim();
  const stateRecords = catalog.filter(
    (r) => String(r.jurisdiction?.state || '').toLowerCase() === normalizedState.toLowerCase()
  );
  const municipalRec = stateRecords.find((r) => r.authorityLevel === 'municipal') || null;
  const stateRec = stateRecords.find((r) => r.authorityLevel === 'state') || null;
  const districtRec = catalog.find((r) => r.authorityLevel === 'district') || null;
  const centralRec = catalog.find((r) => r.authorityLevel === 'central') || null;
  const institutionalRec = catalog.find((r) => r.authorityLevel === 'institutional') || null;

  const isUnlistedState =
    normalizedState &&
    normalizedState !== 'All-India / Central' &&
    stateRecords.length === 0;

  return {
    roadOwner: safeOwner,
    roadOwnerLabel: ROAD_OWNER_LABELS[safeOwner],
    isUnlistedState,
    tiers: [
      {
        level: 'municipal',
        title: AUTHORITY_LEVEL_LABELS.municipal,
        appliesNow: safeOwner === 'municipal' || safeOwner === 'unknown',
        responsibility:
          'Issues local street-cut permits, collects reinstatement deposits, oversees barricading on city streets, and records completion inspection.',
        availability: municipalRec
          ? municipalRec.freshness?.canPresentAsCurrentVerified
            ? 'verified'
            : municipalRec.verificationStatus
          : 'missing',
        linkedRecord: municipalRec,
        note: municipalRec
          ? `Confirm ward office and permit scope on ${municipalRec.source?.issuingAuthority}.`
          : `No verified municipal SOP is bundled for ${normalizedState || 'this state'} — confirm your ULB / Municipal Corporation directly.`,
      },
      {
        level: 'district',
        title: AUTHORITY_LEVEL_LABELS.district,
        appliesNow: safeOwner === 'district_panchayat' || safeOwner === 'state_pwd',
        responsibility:
          'District Collectorate, PWD Division, and Block/Panchayat engineering offices handle Major District Roads (MDR), rural roads, and inter-agency utility disputes.',
        availability: districtRec?.verificationStatus || 'missing',
        linkedRecord: districtRec,
        note: 'District officer phone numbers are not invented or bundled here; confirm the local PWD Executive Engineer or Collectorate office via your state portal.',
      },
      {
        level: 'state',
        title: AUTHORITY_LEVEL_LABELS.state,
        appliesNow: safeOwner === 'state_pwd' || safeOwner === 'municipal',
        responsibility:
          'State PWD maintains state highways/arterial link roads; State grievance portals accept escalations for unresolved local or PWD complaints.',
        availability: stateRec
          ? stateRec.freshness?.canPresentAsCurrentVerified
            ? 'verified'
            : stateRec.verificationStatus
          : 'unavailable_state_specific',
        linkedRecord: stateRec,
        note: stateRec
          ? `State grievance route: ${stateRec.source?.issuingAuthority}.`
          : 'State-specific road portal is unavailable in this catalog; verify directly on your State government portal.',
      },
      {
        level: 'central',
        title: AUTHORITY_LEVEL_LABELS.central,
        appliesNow: safeOwner === 'national_highway',
        responsibility:
          'MoRTH / NHAI govern National Highways; MoHUA / CPWD provide policy context; CPGRAMS and Central RTI apply strictly to Central agencies.',
        availability: centralRec?.verificationStatus || 'verified',
        linkedRecord: centralRec,
        note:
          safeOwner === 'national_highway'
            ? 'Municipal helplines (such as 1916/1913) do not govern National Highways — confirm NHAI/MoRTH jurisdiction first.'
            : 'Central frameworks do not issue local street-cut permits or accept municipal RTI requests.',
      },
      {
        level: 'institutional',
        title: AUTHORITY_LEVEL_LABELS.institutional,
        appliesNow: safeOwner === 'institutional',
        responsibility:
          'Campus, industrial estate, cantonment, port, or private enclave estate engineering offices govern unvested internal roads.',
        availability: institutionalRec?.verificationStatus || 'partial',
        linkedRecord: institutionalRec,
        note: 'Confirm whether the lane is publicly vested with the municipality before using city complaint portals.',
      },
    ],
  };
}

/**
 * Neutral, deterministic compliance & observation comparison.
 * Separates user observations from documented findings and avoids inventing
 * deadlines, fees, penalties, or violation assertions.
 */
export function evaluateRoadExcavationComparison(
  draft = {},
  { referenceDate = new Date() } = {}
) {
  const todayStr = toDayUtc(referenceDate).toISOString().slice(0, 10);
  const findings = [];
  const validationErrors = [];

  const dateChecks = [
    ['permitStartDate', false, 'Permit start date'],
    ['excavationEndDate', false, 'Excavation end date'],
    ['restorationDeadlineDate', false, 'Restoration deadline'],
    ['observationDate', true, 'Site observation date'],
    ['completionDate', true, 'Documented completion date'],
  ];

  for (const [key, forbidFuture, label] of dateChecks) {
    const val = String(draft[key] || '').trim();
    if (!val) continue;
    if (!isValidIsoDate(val)) {
      validationErrors.push(`${label} must be a valid YYYY-MM-DD calendar date.`);
    } else if (forbidFuture && val > todayStr) {
      validationErrors.push(`${label} cannot be in the future (${todayStr} UTC).`);
    }
  }

  const textScan = scanForSensitiveInput(
    [draft.permitReference, draft.corridorNote, draft.userNotes].filter(Boolean).join(' ')
  );
  if (textScan.hasSensitive) {
    validationErrors.push(
      `Remove sensitive details (${textScan.hits.map((h) => h.label).join(', ')}) before saving or exporting.`
    );
  }

  const hasPermit = ['published_permit', 'amended_permit'].includes(draft.permitSource);
  const sameStretch = draft.stretchMatch === 'same_stretch';
  const relevantPermit = hasPermit && sameStretch;

  if (!hasPermit) {
    findings.push(
      draft.permitSource === 'conflicting_records'
        ? 'Permit records appear conflicting. Request the latest signed revision from the road-owning authority.'
        : 'Permit status is unconfirmed. Absence of a visible notice does not by itself establish unauthorised work (emergency repairs or unposted orders may exist).'
    );
  } else if (!sameStretch) {
    findings.push('Confirm that the permit covers this exact road stretch before comparing permit dates.');
  }

  if (!draft.observationDate) {
    findings.push('Observation date is missing — record the date you observed the excavation or surface.');
  }

  const invertedPermit =
    draft.permitStartDate &&
    draft.excavationEndDate &&
    isValidIsoDate(draft.permitStartDate) &&
    isValidIsoDate(draft.excavationEndDate) &&
    draft.permitStartDate > draft.excavationEndDate;

  if (invertedPermit) {
    findings.push('Entered permit start and excavation end dates conflict. Re-check the original permit or amendment.');
  } else if (relevantPermit) {
    if (!draft.permitStartDate || !draft.excavationEndDate) {
      findings.push('Permit window is incomplete; fill both start and excavation end dates if printed on the permit.');
    } else if (draft.observationDate && draft.workStage === 'excavation_underway') {
      findings.push(
        draft.observationDate < draft.permitStartDate || draft.observationDate > draft.excavationEndDate
          ? 'Resident observation falls outside the entered excavation window. Ask the issuer whether an extension or emergency permit applies.'
          : 'Resident observation falls inside the entered excavation window. This alone does not confirm site safety or reinstatement compliance.'
      );
    }
  }

  if (
    relevantPermit &&
    draft.permitUtility &&
    draft.observedUtility &&
    draft.permitUtility !== 'unknown' &&
    draft.observedUtility !== 'unknown' &&
    draft.permitUtility !== draft.observedUtility
  ) {
    findings.push(
      'Utility shown on permit differs from signage observed at site. Request confirmation of the authorised agency and contractor.'
    );
  }

  // Non-binding safety awareness cue reusing upRoadCutService.assessRoadCutSafetyRisk
  let safetyCue = null;
  if (draft.barrierCondition === 'partial_or_unlit' || draft.barrierCondition === 'not_seen') {
    safetyCue = assessRoadCutSafetyRisk({
      hasWarningBarricades: draft.barrierCondition === 'present_full',
      hasRetroreflectiveTapeOrNightLighting: draft.barrierCondition === 'present_full',
      isNearSchoolOrHospital: Boolean(draft.nearSchoolOrHospital),
      isMainArterialRoad: Boolean(draft.mainArterialRoad),
      trenchDepthMeters: draft.deepTrenchObserved ? 1.6 : 0.6,
    });
    findings.push(
      'Safety barrier gap observed by resident (keep a safe distance and do not enter the trench). Report the barrier condition to the road owner for inspection.'
    );
  }

  if (draft.completionRecord === 'conflicting_records') {
    findings.push('Completion records conflict across agencies. Request the signed road restoration record.');
  } else if (draft.completionRecord === 'utility_completion_only') {
    findings.push('A utility agency completion note does not by itself establish road surface restoration approval.');
  }

  const hasCert = draft.completionRecord === 'restoration_certificate';
  if (draft.completionDate && !hasCert && draft.completionRecord !== 'utility_completion_only') {
    findings.push('A completion date was entered without a matching completion document. Confirm the primary source.');
  }
  if (hasCert && !draft.completionDate) {
    findings.push('Restoration certificate selected, but documented completion date is missing.');
  }

  if (!draft.restorationDeadlineDate) {
    findings.push(
      'Restoration deadline is unknown — do not substitute the excavation end date as the restoration due date.'
    );
  }

  const impossibleCompletion =
    relevantPermit &&
    draft.permitStartDate &&
    draft.completionDate &&
    draft.completionDate < draft.permitStartDate;

  if (impossibleCompletion) {
    findings.push('Recorded completion precedes permit start date. Confirm both records refer to the same work.');
  } else if (relevantPermit && !invertedPermit && draft.restorationDeadlineDate) {
    if (draft.permitStartDate && draft.restorationDeadlineDate < draft.permitStartDate) {
      findings.push('Entered restoration deadline precedes permit start date. Re-check the permit record.');
    } else if (hasCert && draft.completionDate) {
      findings.push(
        draft.completionDate > draft.restorationDeadlineDate
          ? 'Documented completion date is after the stated restoration deadline. Check whether an extension was granted.'
          : 'Documented completion date is on or before the stated restoration deadline.'
      );
    } else if (draft.observationDate && draft.observationDate > draft.restorationDeadlineDate) {
      findings.push(
        'Observation date is after the stated restoration deadline. Ask the road-owning authority for the current reinstatement schedule or completion record.'
      );
    }
  }

  if (
    relevantPermit &&
    !impossibleCompletion &&
    hasCert &&
    draft.completionDate &&
    draft.observationDate &&
    draft.observationDate >= draft.completionDate &&
    ['open_trench', 'temporary_patch', 'uneven_or_settled'].includes(draft.surfaceCondition)
  ) {
    findings.push(
      'Observed surface condition differs from the documented completion certificate. Request a joint site reinspection.'
    );
  }

  if (!hasCert && draft.surfaceCondition === 'restored_appearance') {
    findings.push(
      'Surface appears paved, which alone does not confirm documented completion sign-off or defect-liability terms.'
    );
  }

  return {
    valid: validationErrors.length === 0,
    validationErrors,
    findings,
    safetyCue,
    isUnverifiedObservation: true,
  };
}

/**
 * Generates an editable, neutral structured summary preserving official citations,
 * dates, evidence metadata inventory, and explicit non-submission boundary.
 */
export function generateRoadExcavationSummary({
  caseForm = {},
  comparison = null,
  authorityMap = null,
  evidenceItems = [],
  checkedItems = {},
  checklistItems = [],
  catalog = [],
  generatedDate = new Date().toISOString().slice(0, 10),
} = {}) {
  const effectiveComparison =
    comparison || evaluateRoadExcavationComparison(caseForm, { referenceDate: generatedDate });

  const relevantSources = (catalog || [])
    .filter((rec) => {
      if (rec.freshness?.isStale) return false;
      if (rec.verificationStatus === 'retired') return false;
      const recState = String(rec.jurisdiction?.state || '').toLowerCase();
      const targetState = String(caseForm.state || '').toLowerCase();
      return recState === targetState || recState === 'all-india / central';
    })
    .slice(0, 6);

  const staleNoticeCount = (catalog || []).filter((r) => r.freshness?.isStale).length;

  const lines = [
    `ROAD EXCAVATION & POST-WORK RESTORATION OBSERVATION SUMMARY · ${generatedDate}`,
    'Status: Unverified resident observation (review & redact before sharing; not an official compliance determination)',
    '',
    '1. CONTEXT & JURISDICTION',
    `- State / Region: ${caseForm.state || 'Not specified'}`,
    `- Ward / General stretch (non-personal): ${sanitizePlainText(caseForm.corridorNote || 'Not provided', { max: 160, multiline: false })}`,
    `- Road owner category: ${ROAD_OWNER_LABELS[caseForm.roadOwner] || ROAD_OWNER_LABELS.unknown}`,
    `- Issue category: ${ROAD_EXCAVATION_ISSUE_LABELS[caseForm.issueType] || ROAD_EXCAVATION_ISSUE_LABELS.not_selected}`,
    `- Public permit reference (optional): ${sanitizePlainText(caseForm.permitReference || 'Not entered', { max: 60, multiline: false })}`,
    '',
    '2. PERMIT vs SITE OBSERVATION & DATES',
    `- Permit record status: ${PERMIT_SOURCE_LABELS[caseForm.permitSource] || PERMIT_SOURCE_LABELS.not_checked}`,
    `- Stretch comparison: ${STRETCH_MATCH_LABELS[caseForm.stretchMatch] || STRETCH_MATCH_LABELS.unchecked}`,
    `- Utility on permit: ${UTILITY_LABELS[caseForm.permitUtility] || UTILITY_LABELS.unknown}`,
    `- Utility seen at site: ${UTILITY_LABELS[caseForm.observedUtility] || UTILITY_LABELS.unknown}`,
    `- Permit start / Excavation end: ${caseForm.permitStartDate || 'Unknown'} to ${caseForm.excavationEndDate || 'Unknown'}`,
    `- Restoration deadline on record: ${caseForm.restorationDeadlineDate || 'Unknown'}`,
    `- Observation date: ${caseForm.observationDate || 'Not entered'}`,
    `- Work stage: ${WORK_STAGE_LABELS[caseForm.workStage] || WORK_STAGE_LABELS.unknown}`,
    `- Safety barriers: ${BARRIER_LABELS[caseForm.barrierCondition] || BARRIER_LABELS.unknown}`,
    `- Road surface condition: ${SURFACE_LABELS[caseForm.surfaceCondition] || SURFACE_LABELS.unknown}`,
    `- Completion record: ${COMPLETION_RECORD_LABELS[caseForm.completionRecord] || COMPLETION_RECORD_LABELS.not_checked} (Date: ${caseForm.completionDate || 'Unknown'})`,
    '',
    '3. COMPARISON NOTES (OBSERVATIONS ONLY)',
    ...(effectiveComparison.findings.length
      ? effectiveComparison.findings.map((f) => `- ${f}`)
      : ['- No discrepancies recorded.']),
    '',
    '4. PREPARATION CHECKLIST & EVIDENCE INVENTORY (METADATA ONLY — NO FILES ATTACHED)',
    ...checklistItems.map(
      (item) => `- [${checkedItems[item.id] ? 'x' : ' '}] ${item.label}`
    ),
    ...(evidenceItems.length
      ? evidenceItems.map(
          (ev, idx) =>
            `- Evidence #${idx + 1}: ${ev.fileName} (${ev.mimeType}, ${ev.sizeLabel}, metadataStripped=${Boolean(ev.metadataStripped)})`
        )
      : ['- No local evidence files listed.']),
    '',
    '5. RESIDENT NOTE (NEUTRAL & NON-IDENTIFYING)',
    sanitizePlainText(
      caseForm.userNotes ||
        'Please confirm the applicable permit reference, responsible utility agency, safety barrier requirement, and restoration completion record.',
      { max: 600, multiline: true }
    ),
    '',
    '6. RELEVANT AUTHORITATIVE SOURCES (CONFIRM LIVE DETAILS WHEN LEAVING CIVIC HELP SETU)',
    ...(authorityMap?.tiers
      ? authorityMap.tiers
          .filter((t) => t.appliesNow)
          .map((t) => `- [${t.level.toUpperCase()}] ${t.title}: ${t.note}`)
      : []),
    ...(relevantSources.length
      ? relevantSources.map(
          (r) =>
            `- ${r.id} | ${r.source?.title} | ${r.source?.issuingAuthority} | ${r.source?.url || 'Official URL unavailable'} | Published: ${r.source?.publicationDate || 'unavailable'} | Checked: ${r.source?.lastVerifiedDate}`
        )
      : ['- Confirm the responsible road custodian portal directly; no current local directory link matched.']),
    ...(staleNoticeCount > 0
      ? [`- Note: ${staleNoticeCount} source record(s) exceeded freshness policy and were excluded from current verified citations.`]
      : []),
    '',
    `NOTICE: ${PRIVACY_AND_BOUNDARY_NOTICES.noAutoSubmit}`,
  ];

  return lines.join('\n');
}

/**
 * Validates public correction requests and classification appeals (zero PII).
 */
export function validateCorrectionPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: ['Payload must be a JSON object.'], sanitized: null };
  }

  const submissionKind = SUBMISSION_KINDS.includes(payload.submissionKind)
    ? payload.submissionKind
    : 'source_correction';

  const recordId = sanitizePlainText(payload.recordId || '', { max: 40, multiline: false });
  const appealTarget = APPEAL_TARGETS.includes(payload.appealTarget)
    ? payload.appealTarget
    : 'authority_mapping';
  const reason = sanitizePlainText(payload.reason || '', { max: 60, multiline: false });
  const note = sanitizePlainText(payload.note || '', { max: 400, multiline: true });
  const suggestedUrlRaw = payload.suggestedUrl ? String(payload.suggestedUrl).trim() : '';

  if (submissionKind === 'source_correction') {
    if (!RECORD_ID_REGEX.test(recordId)) {
      errors.push('Valid catalog recordId is required for source correction.');
    }
  } else if (recordId && recordId !== 'CASE-CLASSIFICATION' && !RECORD_ID_REGEX.test(recordId)) {
    errors.push('Invalid recordId for classification appeal.');
  }

  if (!CORRECTION_REASONS.includes(reason)) {
    errors.push('Select a valid correction or appeal reason.');
  }
  if (!note || note.length < 8) {
    errors.push('Provide a short non-personal description (at least 8 characters).');
  }

  let suggestedUrl = null;
  if (suggestedUrlRaw) {
    const urlCheck = normalizeUrlOrNull(suggestedUrlRaw);
    if (!urlCheck.ok || !urlCheck.url) {
      errors.push('Suggested URL must be a valid HTTPS URL without credentials.');
    } else {
      suggestedUrl = urlCheck.url;
    }
  }

  const piiCheck = scanForSensitiveInput(`${note} ${suggestedUrlRaw}`);
  if (piiCheck.hasSensitive) {
    errors.push(
      `Personal or sensitive details detected (${piiCheck.hits.map((h) => h.label).join(', ')}). Remove them before submitting.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      submissionKind,
      appealTarget,
      recordId: submissionKind === 'classification_appeal' && !recordId ? 'CASE-CLASSIFICATION' : recordId,
      reason,
      note,
      suggestedUrl,
    },
  };
}

const ACTION_TO_STATUS = Object.freeze({
  approve: 'verified',
  needs_correction: 'unverified',
  correct: 'verified',
  reject: 'conflicting',
  retire: 'retired',
  reopen: 'unverified',
});

/**
 * Validates maintainer review state transitions and prevents silent overwrites
 * or updates to retired records without explicit `reopen`.
 */
export function validateReviewTransition(payload, currentReview, todayIso) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Payload must be an object.'], sanitized: null };
  }

  const action = sanitizePlainText(payload.action || '', { max: 32, multiline: false });
  if (!REVIEW_ACTIONS.includes(action)) {
    errors.push(`Unsupported review action "${action}".`);
  }

  const currentStatus = currentReview?.statusOverride || null;
  if (currentStatus === 'retired' && action !== 'reopen') {
    errors.push('Retired records must be reopened before other review actions.');
  }
  if (currentStatus !== 'retired' && action === 'reopen') {
    errors.push('Only retired records can be reopened.');
  }

  const reason = sanitizePlainText(payload.reason || '', { max: 240, multiline: false });
  if (!reason || reason.length < 4) {
    errors.push('Maintainer audit reason (at least 4 characters) is required.');
  }

  const pii = scanForSensitiveInput(reason);
  if (pii.hasSensitive) {
    errors.push('Audit reason must not contain personal identifiers or credentials.');
  }

  let correctedUrl = null;
  if (payload.correctedUrl) {
    const check = normalizeUrlOrNull(payload.correctedUrl);
    if (!check.ok || !check.url) {
      errors.push('correctedUrl must be a valid HTTPS URL.');
    } else {
      correctedUrl = check.url;
    }
  }

  const correctedRequirement = payload.correctedRequirement
    ? sanitizePlainText(payload.correctedRequirement, { max: 500, multiline: true })
    : null;
  if (correctedRequirement && scanForSensitiveInput(correctedRequirement).hasSensitive) {
    errors.push('correctedRequirement must not contain personal details.');
  }

  let correctedLastVerifiedDate = null;
  if (payload.correctedLastVerifiedDate) {
    const dateStr = String(payload.correctedLastVerifiedDate).trim();
    if (!isValidIsoDate(dateStr) || (todayIso && dateStr > todayIso)) {
      errors.push('correctedLastVerifiedDate must be a valid past or current YYYY-MM-DD date.');
    } else {
      correctedLastVerifiedDate = dateStr;
    }
  }

  const linkedReceiptCode = payload.linkedReceiptCode
    ? sanitizePlainText(payload.linkedReceiptCode, { max: 32, multiline: false })
    : null;

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      action,
      nextStatus: ACTION_TO_STATUS[action] || 'unverified',
      reason,
      correctedUrl,
      correctedRequirement,
      correctedLastVerifiedDate,
      linkedReceiptCode,
    },
  };
}

export function validateCorrectionResolution(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Payload must be an object.'], sanitized: null };
  }
  const receiptCode = sanitizePlainText(payload.receiptCode || '', { max: 32, multiline: false });
  if (!/^REX-COR-[A-F0-9]{4}-[A-F0-9]{4}$/.test(receiptCode)) {
    errors.push('Invalid correction receiptCode format.');
  }
  const resolution = sanitizePlainText(payload.resolution || '', { max: 24, multiline: false });
  if (!CORRECTION_RESOLUTIONS.includes(resolution)) {
    errors.push('Invalid correction resolution.');
  }
  const reason = sanitizePlainText(payload.reason || '', { max: 240, multiline: false });
  if (!reason || reason.length < 4) {
    errors.push('Resolution reason (at least 4 characters) is required.');
  }
  if (scanForSensitiveInput(reason).hasSensitive) {
    errors.push('Resolution reason must not contain personal information.');
  }
  return {
    valid: errors.length === 0,
    errors,
    sanitized: { receiptCode, resolution, reason },
  };
}

/**
 * Computes field-level changes (`from -> to`) for append-only audit logs.
 */
export function computeRecordDiff(beforeDoc = {}, afterDoc = {}) {
  const fields = [
    'statusOverride',
    'recordVersion',
    'correctedUrl',
    'correctedRequirement',
    'correctedLastVerifiedDate',
    'pendingFlag',
  ];
  const changes = [];
  for (const field of fields) {
    const prev = beforeDoc?.[field] ?? null;
    const next = afterDoc?.[field] ?? null;
    if (prev !== next) {
      changes.push({ field, from: prev, to: next });
    }
  }
  return changes;
}

export {
  EVIDENCE_POLICY,
  FOLLOWUP_LIMITS,
  PRIVACY_AND_BOUNDARY_NOTICES,
};

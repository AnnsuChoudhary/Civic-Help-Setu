/**
 * Pure domain engine for the Footpath Encroachment and Accessible Walking Route
 * Resolution Planner (#4296).
 *
 * Shared symmetrically by React UI and the Vercel serverless API handler.
 * All relative imports carry explicit `.js` extensions for Node ESM compatibility.
 */

import {
  APPEAL_TARGETS,
  AUTHORITY_LEVELS,
  AUTHORITY_LEVEL_LABELS,
  CORRECTION_REASONS,
  CORRECTION_RESOLUTIONS,
  DETOUR_ACCESS_CHECKS,
  EVIDENCE_CHECKLIST_TAGS,
  FOLLOWUP_LIMITS,
  FOOTPATH_ISSUE_LABELS,
  FOOTPATH_SCHEMA_VERSION,
  FRESHNESS_MAX_AGE_DAYS,
  FRESHNESS_TIERS,
  LINK_CONDITIONS,
  LINK_SEGMENTS,
  MOBILITY_NEEDS_LABELS,
  MOBILITY_NEEDS_OPTIONS,
  PRIVACY_AND_BOUNDARY_NOTICES,
  RECORD_CATEGORIES,
  REVIEW_ACTIONS,
  ROAD_OWNER_LABELS,
  ROAD_OWNER_OPTIONS,
  SORT_OPTIONS,
  SUBMISSION_KINDS,
  VERIFICATION_STATUSES,
  WORK_PROGRESS_STAGES,
} from '../constants/footpathResolution.js';
import { FOOTPATH_SOURCE_CATALOG } from '../data/footpathResolutionCatalog.js';
import { sanitizePlainText, safeHttpUrl } from '../utils/safeContent.js';
import { inspectStringForPII } from './piiLeakageGuardService.js';

const RECORD_ID_REGEX = /^FPR-[A-Z0-9]{2,6}-[A-Z0-9]{2,12}-\d{3}$/;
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
  encroachment: ['blocked', 'obstruction', 'footpath', 'sidewalk', 'pavement', 'vendor', 'stall'],
  footpath: ['sidewalk', 'pavement', 'walkway', 'pedestrian', 'walking', 'curb'],
  wheelchair: ['ramp', 'step-free', 'curb', 'accessibility', 'rpwd', 'mobility'],
  ramp: ['curb', 'wheelchair', 'step-free', 'slope', 'steps'],
  tactile: ['blind', 'low-vision', 'wayfinding', 'rpwd', 'accessibility'],
  detour: ['alternative', 'bypass', 'crossing', 'continuity', 'route'],
  mumbai: ['bmc', 'mcgm', 'maharashtra', '1916'],
  chennai: ['gcc', 'tamil nadu', '1913', 'pgr'],
  bengaluru: ['bbmp', 'dult', 'karnataka', 'ipgrs', 'janaspandana'],
  delhi: ['mcd', 'pgms', 'pwd', 'ndmc'],
  lucknow: ['jansunwai', 'uttar pradesh', 'igrs'],
  highway: ['morth', 'nhai', 'central'],
  campus: ['institutional', 'estate', 'cantonment', 'facilities'],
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

/**
 * Validates one source catalog record at ingestion time.
 */
export function validateSourceRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: ['Record must be an object.'] };
  }

  if (record.schemaVersion !== FOOTPATH_SCHEMA_VERSION) {
    errors.push(
      `Unsupported schemaVersion "${record.schemaVersion}"; expected "${FOOTPATH_SCHEMA_VERSION}".`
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
 * Ingests source records with deduplication and deterministic ordering.
 * Exact duplicates collapse cleanly; conflicting duplicates with the same ID throw.
 */
export function ingestFootpathCatalog(records = FOOTPATH_SOURCE_CATALOG) {
  if (!Array.isArray(records)) {
    throw new Error('Catalog records must be an array.');
  }
  const map = new Map();
  for (const row of records) {
    const validation = validateSourceRecord(row);
    if (!validation.valid) {
      throw new Error(`Invalid record "${row?.id || 'unknown'}": ${validation.errors.join(' ')}`);
    }
    const serialized = JSON.stringify(row);
    if (map.has(row.id)) {
      if (JSON.stringify(map.get(row.id)) !== serialized) {
        throw new Error(`Conflicting duplicate record "${row.id}" detected during ingestion.`);
      }
      continue;
    }
    map.set(row.id, structuredClone(row));
  }
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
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
      : freshnessMaxAgeDays[record?.freshnessTier] ?? FRESHNESS_MAX_AGE_DAYS.encroachment_sop;

  const verifiedDt = parseStrictIsoDate(record?.source?.lastVerifiedDate);
  if (!verifiedDt) {
    return {
      ageDays: null,
      maxAgeDays,
      isStale: true,
      isFutureDated: false,
      state: 'invalid_date',
      label: 'Invalid verification date — cannot rely on as current verified fact',
      canPresentAsCurrentVerified: false,
    };
  }

  const ageDays = Math.floor((refDay.getTime() - verifiedDt.getTime()) / MS_PER_DAY);
  if (ageDays < 0) {
    return {
      ageDays,
      maxAgeDays,
      isStale: true,
      isFutureDated: true,
      state: 'future_dated',
      label: 'Future-dated verification timestamp — unverified',
      canPresentAsCurrentVerified: false,
    };
  }

  const isStale = ageDays >= maxAgeDays;
  if (isStale) {
    return {
      ageDays,
      maxAgeDays,
      isStale: true,
      isFutureDated: false,
      state: 'stale',
      label: `Stale (${ageDays}d old; review interval ${maxAgeDays}d) — confirm directly with authority`,
      canPresentAsCurrentVerified: false,
    };
  }

  const statusAllowsVerified = record?.verificationStatus === 'verified';
  return {
    ageDays,
    maxAgeDays,
    isStale: false,
    isFutureDated: false,
    state: statusAllowsVerified ? 'current' : 'non_verified_status',
    label: statusAllowsVerified
      ? `Current (${ageDays}d / ${maxAgeDays}d review cycle)`
      : 'Not independently verified as current — review caveats below',
    canPresentAsCurrentVerified: statusAllowsVerified,
  };
}

/**
 * Combines bundled validated records with optional server review overlays.
 */
export function getFootpathCatalog({
  records = FOOTPATH_SOURCE_CATALOG,
  reviewOverlays = {},
  referenceDate = new Date(),
  freshnessMaxAgeDays = FRESHNESS_MAX_AGE_DAYS,
  includeRetired = false,
} = {}) {
  const base = ingestFootpathCatalog(records);
  const enriched = [];

  for (const row of base) {
    const overlay = reviewOverlays && typeof reviewOverlays === 'object' ? reviewOverlays[row.id] : null;
    const effective = structuredClone(row);
    let revision = 0;

    if (overlay && typeof overlay === 'object') {
      if (VERIFICATION_STATUSES.includes(overlay.statusOverride)) {
        effective.verificationStatus = overlay.statusOverride;
      }
      if (overlay.correctedUrl !== undefined) {
        const urlRes = normalizeUrlOrNull(overlay.correctedUrl);
        if (urlRes.ok) effective.source.url = urlRes.url;
      }
      if (typeof overlay.correctedRequirement === 'string' && overlay.correctedRequirement.trim()) {
        effective.officialRequirement = sanitizePlainText(overlay.correctedRequirement, { max: 800 });
      }
      if (overlay.correctedLastVerifiedDate && isValidIsoDate(overlay.correctedLastVerifiedDate)) {
        effective.source.lastVerifiedDate = overlay.correctedLastVerifiedDate;
      }
      if (Number.isInteger(overlay.recordVersion) && overlay.recordVersion >= effective.recordVersion) {
        effective.recordVersion = overlay.recordVersion;
      }
      if (Number.isInteger(overlay.revision) && overlay.revision >= 0) {
        revision = overlay.revision;
      }
    }

    if (!includeRetired && effective.verificationStatus === 'retired') {
      continue;
    }

    const freshness = evaluateRecordFreshness(effective, { referenceDate, freshnessMaxAgeDays });
    enriched.push({
      ...effective,
      freshness,
      reviewMeta: {
        revision,
        lastAction: overlay?.lastAction || null,
        lastReviewedAt: overlay?.lastReviewedAt || null,
        lastReviewedBy: overlay?.lastReviewedBy || null,
        lastReason: overlay?.lastReason || null,
        pendingFlag: Boolean(overlay?.pendingFlag),
      },
    });
  }

  return enriched;
}

/**
 * Deterministic search and filtering across phrase, state, authority tier,
 * category, record ID, verification status, and freshness state.
 */
export function searchFootpathRecords(
  catalog = [],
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
  const rawQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';
  const tokens = rawQuery ? rawQuery.split(/\s+/).filter(Boolean) : [];
  const exactRecordIdFilter = typeof recordId === 'string' ? recordId.trim().toUpperCase() : '';

  const scored = [];
  for (const rec of catalog) {
    if (state && rec.jurisdiction?.state !== state) continue;
    if (authorityLevel && rec.authorityLevel !== authorityLevel) continue;
    if (category && rec.category !== category) continue;
    if (exactRecordIdFilter && !rec.id.toUpperCase().includes(exactRecordIdFilter)) continue;
    if (verificationStatus && rec.verificationStatus !== verificationStatus) continue;
    if (freshnessState === 'fresh_only' && rec.freshness?.isStale) continue;
    if (freshnessState === 'stale_only' && !rec.freshness?.isStale) continue;
    if (freshnessState === 'review_queue' && !rec.reviewMeta?.pendingFlag && rec.verificationStatus === 'verified') {
      continue;
    }

    const haystack = [
      rec.id,
      rec.title,
      rec.authorityLevel,
      AUTHORITY_LEVEL_LABELS[rec.authorityLevel],
      rec.category,
      rec.jurisdiction?.state,
      rec.jurisdiction?.district,
      rec.jurisdiction?.municipality,
      rec.source?.title,
      rec.source?.issuingAuthority,
      rec.source?.jurisdiction,
      rec.source?.url || '',
      rec.officialRequirement,
      rec.explanatoryTip,
      ...(rec.supportedIssueTypes || []),
      'footpath sidewalk pavement encroachment walking pedestrian ramp tactile',
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    let matchScore = 0;
    if (tokens.length > 0) {
      let allMatched = true;
      for (const token of tokens) {
        const variants = [token, ...(SEARCH_SYNONYMS[token] || [])];
        const matchedVariant = variants.find((v) => haystack.includes(v));
        if (!matchedVariant) {
          allMatched = false;
          break;
        }
        if (rec.id.toLowerCase() === token) matchScore += 100;
        else if (rec.id.toLowerCase().includes(token)) matchScore += 45;
        else if (rec.title.toLowerCase().includes(token)) matchScore += 25;
        else if (rec.source?.issuingAuthority?.toLowerCase().includes(token)) matchScore += 20;
        else if (matchedVariant === token) matchScore += 10;
        else matchScore += 5;
      }
      if (!allMatched) continue;
    }

    scored.push({ rec, matchScore });
  }

  scored.sort((a, b) => {
    if (safeSort === 'last_verified_desc') {
      const cmp = (b.rec.source?.lastVerifiedDate || '').localeCompare(
        a.rec.source?.lastVerifiedDate || '',
        'en'
      );
      if (cmp !== 0) return cmp;
    } else if (safeSort === 'authority_tier') {
      const tierCmp =
        (AUTHORITY_ORDER[a.rec.authorityLevel] ?? 9) - (AUTHORITY_ORDER[b.rec.authorityLevel] ?? 9);
      if (tierCmp !== 0) return tierCmp;
    } else if (safeSort === 'relevance') {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      const verA = a.rec.freshness?.canPresentAsCurrentVerified ? 0 : 1;
      const verB = b.rec.freshness?.canPresentAsCurrentVerified ? 0 : 1;
      if (verA !== verB) return verA - verB;
      const tierCmp =
        (AUTHORITY_ORDER[a.rec.authorityLevel] ?? 9) - (AUTHORITY_ORDER[b.rec.authorityLevel] ?? 9);
      if (tierCmp !== 0) return tierCmp;
    }
    return a.rec.id.localeCompare(b.rec.id, 'en');
  });

  const rankingExplanation =
    safeSort === 'relevance'
      ? 'Ordered deterministically by: query match score (exact ID > title/authority > phrase/synonym), then current verified status, then authority tier (Municipal → Institutional), then Record ID.'
      : safeSort === 'authority_tier'
        ? 'Ordered deterministically by: authority tier (Municipal → District → State → Central → Institutional), then Record ID.'
        : safeSort === 'last_verified_desc'
          ? 'Ordered deterministically by: newest lastVerifiedDate descending, then Record ID.'
          : 'Ordered deterministically by: Record ID ascending (A–Z).';

  return {
    items: scored.map((entry) => entry.rec),
    totalCount: scored.length,
    rankingExplanation,
  };
}

/**
 * Separates Central, State, District, Municipal, and Institutional responsibilities
 * without merging jurisdictions or assuming municipal custody on non-municipal roads.
 */
export function mapFootpathIssueToAuthorities(caseForm = {}, catalog = []) {
  const state = typeof caseForm.state === 'string' && caseForm.state.trim() ? caseForm.state.trim() : 'Maharashtra';
  const roadOwner = ROAD_OWNER_OPTIONS.includes(caseForm.roadOwner) ? caseForm.roadOwner : 'unknown';
  const issueType = caseForm.issueType || 'not_selected';
  const isKnownState = FOOTPATH_SOURCE_CATALOG.some((r) => r.jurisdiction?.state === state);

  const findPreferred = (level, preferredState = state) => {
    const candidates = catalog.filter(
      (r) =>
        r.authorityLevel === level &&
        (level === 'central' || level === 'district' || level === 'institutional'
          ? true
          : r.jurisdiction?.state === preferredState)
    );
    return (
      candidates.find((r) => r.freshness?.canPresentAsCurrentVerified) ||
      candidates.find((r) => r.verificationStatus === 'partial') ||
      candidates[0] ||
      null
    );
  };

  const municipalRec = findPreferred('municipal');
  const stateRec = findPreferred('state');
  const districtRec = findPreferred('district');
  const centralRec =
    roadOwner === 'national_highway'
      ? catalog.find((r) => r.id === 'FPR-IN-CPGR-004') || findPreferred('central')
      : catalog.find((r) => r.id === 'FPR-IN-MOHU-001') || findPreferred('central');
  const institutionalRec = findPreferred('institutional');

  const tiers = [
    {
      level: 'municipal',
      title: 'Municipal Corporation / ULB / Panchayat',
      appliesNow: roadOwner === 'municipal',
      availability: municipalRec
        ? municipalRec.freshness?.isStale
          ? 'stale_review_needed'
          : municipalRec.verificationStatus
        : isKnownState
          ? 'unavailable'
          : 'unlisted_state',
      responsibility:
        'Primary custodian for municipal street footpaths, encroachment clearing, curb ramps, tactile tiles, and ward inspections.',
      note: municipalRec
        ? municipalRec.officialRequirement
        : `No verified municipal footpath portal is bundled for "${state}". Confirm your city ULB or ward portal directly.`,
      linkedRecord: municipalRec,
    },
    {
      level: 'district',
      title: 'District PWD / Collectorate',
      appliesNow: roadOwner === 'district_panchayat',
      availability: districtRec?.verificationStatus || 'missing',
      responsibility:
        'District Collectorate / District PWD manages inter-municipal and district roads outside urban municipal corporation limits.',
      note:
        districtRec?.limitationNotice ||
        'District directory contacts are unavailable locally; locate your District Collectorate or PWD division on your State portal.',
      linkedRecord: districtRec,
    },
    {
      level: 'state',
      title: 'State / UT Public Works & State Grievance Portal',
      appliesNow: roadOwner === 'state_pwd',
      availability: stateRec
        ? stateRec.freshness?.isStale
          ? 'stale_review_needed'
          : stateRec.verificationStatus
        : 'unavailable',
      responsibility:
        'State Public Works / Highways departments oversee state roads and state-level escalation portals.',
      note: stateRec
        ? stateRec.officialRequirement
        : `No verified State grievance link is bundled for "${state}". Check the official State Government portal directly.`,
      linkedRecord: stateRec,
    },
    {
      level: 'central',
      title: 'Central Ministries & Highway Authorities (MoHUA / DEPwD / MoRTH / CPGRAMS)',
      appliesNow: roadOwner === 'national_highway',
      availability: centralRec?.verificationStatus || 'verified',
      responsibility:
        'National policy frameworks (MoHUA, DEPwD RPwD accessibility) and National Highway corridors (MoRTH / NHAI via CPGRAMS).',
      note:
        roadOwner === 'national_highway'
          ? 'Highway frontage walkways and crossings belong to NHAI / MoRTH rather than municipal wards.'
          : 'Central portals set national accessibility policy and handle central bodies only; municipal footpath complaints belong to the local body.',
      linkedRecord: centralRec,
    },
    {
      level: 'institutional',
      title: 'Campus / Cantonment / Industrial Estate / Institutional Authority',
      appliesNow: roadOwner === 'institutional',
      availability: institutionalRec?.verificationStatus || 'partial',
      responsibility:
        'Internal footpaths on university, hospital, cantonment, railway-precinct, or industrial estate land sit with the facilities or estate office.',
      note:
        institutionalRec?.officialRequirement ||
        'Ask the campus facilities office or estate management unless the walkway is publicly maintained by the municipality.',
      linkedRecord: institutionalRec,
    },
  ];

  const primaryGuidance =
    roadOwner === 'unknown'
      ? 'Road custodian is marked Unknown. Confirm whether the footpath lies on a Municipal lane, State PWD road, National Highway, or Institutional campus before filing.'
      : roadOwner === 'municipal' && !municipalRec
        ? `Municipal channel for "${state}" is unavailable in this directory. Confirm the local municipality portal directly rather than filing under another city.`
        : `Primary jurisdiction selected: ${ROAD_OWNER_LABELS[roadOwner]} (${FOOTPATH_ISSUE_LABELS[issueType] || issueType}).`;

  return {
    state,
    isKnownState,
    roadOwner,
    issueType,
    primaryGuidance,
    tiers,
  };
}

/**
 * Computes a purely indicative, non-binding community walkability snapshot
 * (zero statutory or accessibility-certification claims).
 */
export function computeIndicativeRouteContinuity(draft = {}) {
  let mainScore = 100;
  let wheelchairPenalty = 0;
  const mainLinks = ['ab', 'bc', 'cd'];

  for (const key of mainLinks) {
    const cond = draft[key] || 'Unchecked';
    if (cond === 'Missing footpath' || cond === 'Steps') {
      mainScore -= 25;
      wheelchairPenalty += 35;
    } else if (cond === 'Blocked ramp' || cond === 'Obstruction') {
      mainScore -= 20;
      wheelchairPenalty += 25;
    } else if (cond === 'Crossing gap' || cond === 'Broken surface') {
      mainScore -= 15;
      wheelchairPenalty += 20;
    }
  }

  return {
    generalWalkingIndicator: Math.max(0, Math.min(100, mainScore)),
    stepFreeIndicator: Math.max(0, Math.min(100, mainScore - wheelchairPenalty)),
    disclaimer:
      'Indicative planning cue derived solely from your entered link observations; never a statutory accessibility audit or clearance.',
  };
}

/**
 * Evaluates the main path sketch, alternative bypass A->E->D, mobility access
 * checks, date sequence, and follow-up state using strictly neutral wording.
 */
export function evaluateFootpathRoutePlan(draft = {}, { referenceDate = new Date() } = {}) {
  const refDayStr = toDayUtc(referenceDate).toISOString().slice(0, 10);
  const validationErrors = [];
  const findings = [];

  if (draft.roadOwner && !ROAD_OWNER_OPTIONS.includes(draft.roadOwner)) {
    validationErrors.push('Select a valid road custodian option.');
  }
  if (draft.mobilityNeed && !MOBILITY_NEEDS_OPTIONS.includes(draft.mobilityNeed)) {
    validationErrors.push('Select a valid mobility need option.');
  }
  if (draft.progress && !WORK_PROGRESS_STAGES.includes(draft.progress)) {
    validationErrors.push('Select a valid complaint progress stage.');
  }

  for (const seg of LINK_SEGMENTS) {
    const val = draft[seg.key] || 'Unchecked';
    if (!LINK_CONDITIONS.includes(val)) {
      validationErrors.push(`Invalid condition for ${seg.label}.`);
    }
  }

  const detourChecks = Array.isArray(draft.detourChecks) ? draft.detourChecks : [];
  if (detourChecks.some((c) => !DETOUR_ACCESS_CHECKS.includes(c))) {
    validationErrors.push('Unknown detour accessibility check entry.');
  }

  const dateFields = [
    ['observationDate', 'Observation date'],
    ['reportedDate', 'Complaint date'],
    ['recheckedDate', 'Revisit date'],
  ];
  for (const [key, label] of dateFields) {
    const val = draft[key];
    if (val) {
      if (!isValidIsoDate(val)) {
        validationErrors.push(`${label} must be a valid calendar date (YYYY-MM-DD).`);
      } else if (val > refDayStr) {
        validationErrors.push(`${label} cannot be in the future (${val} > ${refDayStr}).`);
      }
    }
  }

  if (
    draft.observationDate &&
    draft.reportedDate &&
    isValidIsoDate(draft.observationDate) &&
    isValidIsoDate(draft.reportedDate) &&
    draft.reportedDate < draft.observationDate
  ) {
    findings.push('Complaint date precedes observation date. Confirm the sequence against your records.');
  }
  if (
    draft.reportedDate &&
    draft.recheckedDate &&
    isValidIsoDate(draft.reportedDate) &&
    isValidIsoDate(draft.recheckedDate) &&
    draft.recheckedDate < draft.reportedDate
  ) {
    findings.push('Revisit date precedes complaint date. Check your follow-up chronology.');
  }
  if (
    draft.observationDate &&
    draft.recheckedDate &&
    isValidIsoDate(draft.observationDate) &&
    isValidIsoDate(draft.recheckedDate) &&
    draft.recheckedDate < draft.observationDate
  ) {
    findings.push('Revisit date precedes initial observation date. Verify entered dates.');
  }

  const sensitiveNotesCheck = scanForSensitiveInput(
    `${draft.corridorNote || ''}\n${draft.userNotes || ''}`
  );
  if (sensitiveNotesCheck.hasSensitive) {
    validationErrors.push(
      `Remove personal identifiers (${sensitiveNotesCheck.hits.map((h) => h.label).join(', ')}) from notes or stretch label.`
    );
  }

  const blockedMain = LINK_SEGMENTS.filter(
    (s) => s.group === 'main' && LINK_CONDITIONS.indexOf(draft[s.key] || 'Unchecked') > 1
  ).map((s) => s.label);
  const uncheckedMain = LINK_SEGMENTS.some(
    (s) => s.group === 'main' && (draft[s.key] || 'Unchecked') === 'Unchecked'
  );
  if (blockedMain.length) {
    findings.push(`Reported barriers on main path: ${blockedMain.join(', ')}.`);
  }
  if (uncheckedMain) {
    findings.push('Main path A → B → C → D still has unchecked links.');
  }

  const ae = draft.ae || 'Unchecked';
  const ed = draft.ed || 'Unchecked';
  const altInterrupted =
    LINK_CONDITIONS.indexOf(ae) > 1 || LINK_CONDITIONS.indexOf(ed) > 1;
  let detourStatus;
  if (altInterrupted) {
    detourStatus = 'interrupted';
    findings.push(
      'Alternative path A → E → D has a reported barrier. Ask the road authority to provide a protected step-free temporary passage.'
    );
  } else if (
    ae === 'Passage observed' &&
    ed === 'Passage observed' &&
    detourChecks.length === DETOUR_ACCESS_CHECKS.length
  ) {
    detourStatus = 'candidate_observed';
    findings.push(
      'Candidate alternative A → E → D recorded from your observations and access checks. Reconfirm street conditions before travel.'
    );
  } else {
    detourStatus = 'incomplete';
    findings.push(
      'Alternative A → E → D is incomplete. Observe both links and verify all 4 accessibility checks before relying on it.'
    );
  }

  if (draft.mobilityNeed === 'wheelchair_or_wheeled') {
    findings.push(
      'Wheelchair / mobility-aid focus: verify curb-ramp slopes, clear passage width, and absence of steps on both main and detour segments.'
    );
  } else if (draft.mobilityNeed === 'low_vision_tactile') {
    findings.push(
      'Low-vision focus: verify continuous tactile paving alignment and overhead/side clearance free of protruding stalls or cables.'
    );
  }

  if (!draft.observationDate) {
    findings.push('Observation date missing — add the date you inspected the footpath.');
  }
  if (draft.progress && draft.progress !== 'Preparing' && !draft.reportedDate) {
    findings.push('Complaint date missing for the selected progress stage.');
  }
  if (draft.progress && draft.progress.includes('revisit') && !draft.recheckedDate) {
    findings.push('Revisit date missing for your follow-up observation.');
  }
  if (draft.progress === 'Closure reported') {
    findings.push(
      'An official closure message alone does not verify physical clearance — verify passage on site.'
    );
  } else if (draft.progress === 'Still blocked on revisit') {
    findings.push(
      'Still blocked on revisit: request ward reinspection and reference your earlier complaint number privately.'
    );
  }

  return {
    valid: validationErrors.length === 0,
    validationErrors,
    findings,
    detourStatus,
    continuityCue: computeIndicativeRouteContinuity(draft),
    isUnverifiedObservation: true,
  };
}

/**
 * Generates an editable, neutral structured summary preserving verified official
 * references, dates, evidence metadata inventory, and non-submission notice.
 */
export function generateFootpathSummary({
  caseForm = {},
  evaluation = null,
  authorityMap = null,
  evidenceItems = [],
  checkedItems = {},
  checklistItems = [],
  catalog = [],
  generatedDate = new Date().toISOString().slice(0, 10),
} = {}) {
  const effectiveEval = evaluation || evaluateFootpathRoutePlan(caseForm, { referenceDate: generatedDate });

  const relevantVerifiedSources = (catalog || [])
    .filter((rec) => {
      if (rec.freshness?.isStale || !rec.freshness?.canPresentAsCurrentVerified) return false;
      if (rec.authorityLevel === 'central') return true;
      return rec.jurisdiction?.state === caseForm.state;
    })
    .slice(0, 5);

  const staleOrExcludedCount = (catalog || []).filter(
    (rec) =>
      (rec.jurisdiction?.state === caseForm.state || rec.authorityLevel === 'central') &&
      (rec.freshness?.isStale || !rec.freshness?.canPresentAsCurrentVerified)
  ).length;

  const doneCount = checklistItems.filter((item) => Boolean(checkedItems[item.id])).length;
  const detourChecks = Array.isArray(caseForm.detourChecks) ? caseForm.detourChecks : [];
  const evidenceTags = Array.isArray(caseForm.evidenceTags) ? caseForm.evidenceTags : [];

  const lines = [
    'FOOTPATH ENCROACHMENT & ACCESSIBLE WALKING ROUTE OBSERVATION SUMMARY (RESIDENT OBSERVATION — UNVERIFIED)',
    `Generated: ${generatedDate}`,
    `State / UT: ${caseForm.state || 'Not specified'}`,
    `Corridor / Public Landmark (non-identifying): ${sanitizePlainText(caseForm.corridorNote || 'Not specified', { max: 140 })}`,
    `Road Custodian Category: ${ROAD_OWNER_LABELS[caseForm.roadOwner] || 'Unknown'}`,
    `Issue Category: ${FOOTPATH_ISSUE_LABELS[caseForm.issueType] || 'Not specified'}`,
    `Mobility Focus: ${MOBILITY_NEEDS_LABELS[caseForm.mobilityNeed] || 'General pedestrian'}`,
    `Complaint Progress Stage: ${caseForm.progress || 'Preparing'}`,
    '',
    'DATES RECORDED',
    `- Observation Date: ${caseForm.observationDate || 'Not recorded'}`,
    `- Complaint Date: ${caseForm.reportedDate || 'Not recorded'}`,
    `- Revisit Date: ${caseForm.recheckedDate || 'Not recorded'}`,
    '',
    'ROUTE SKETCH & ACCESSIBILITY CHECKS (SCHEMATIC)',
    ...LINK_SEGMENTS.map((seg) => `- ${seg.label}: ${caseForm[seg.key] || 'Unchecked'}`),
    ...DETOUR_ACCESS_CHECKS.map(
      (chk) => `- ${detourChecks.includes(chk) ? '[x]' : '[ ]'} ${chk}`
    ),
    '',
    'OBSERVATION NOTES (NEUTRAL FACTS ONLY)',
    sanitizePlainText(caseForm.userNotes || 'No extra observation note entered.', { max: 600 }),
    '',
    'OBSERVATION & DETOUR CUES (NOT AN OFFICIAL DETERMINATION)',
    ...effectiveEval.findings.map((f) => `- ${f}`),
    '',
    'EVIDENCE & PREPARATION INVENTORY (LOCAL METADATA ONLY — NO RAW FILES EXPORTED)',
    `- Checklist items verified by user: ${doneCount}/${checklistItems.length}`,
    ...EVIDENCE_CHECKLIST_TAGS.map(
      (tag) => `- ${evidenceTags.includes(tag) ? '[x]' : '[ ]'} ${tag}`
    ),
    ...(evidenceItems.length
      ? evidenceItems.map(
          (item) =>
            `- ${item.fileName} (${item.mimeType}, ${item.sizeLabel}, metadata stripped: ${item.metadataStripped ? 'yes (canvas redraw)' : 'no — check manually'})`
        )
      : ['- No local evidence files attached']),
    '',
    'AUTHORITY RESPONSIBILITY SUMMARY',
    authorityMap?.primaryGuidance || 'Confirm road custodian before filing.',
    '',
    'CURRENT VERIFIED OFFICIAL REFERENCES (CONFIRM DIRECTLY BEFORE SUBMISSION)',
    ...(relevantVerifiedSources.length
      ? relevantVerifiedSources.map(
          (rec) =>
            `- [${rec.id}] ${rec.source.title} (${rec.source.issuingAuthority} | ${rec.jurisdiction.state}) — ${rec.source.url} | Published: ${rec.source.publicationDate || 'unavailable'} | Verified: ${rec.source.lastVerifiedDate}`
        )
      : ['- No current verified municipal/state link is confirmed for this selection. Check the official State/ULB portal directly.']),
    ...(staleOrExcludedCount > 0
      ? [
          `- Note: ${staleOrExcludedCount} unverified, partial, missing, or stale reference(s) were excluded from verified citations.`,
        ]
      : []),
    '',
    PRIVACY_AND_BOUNDARY_NOTICES.nonSubmission,
  ];

  return lines.join('\n');
}

export function validateCorrectionPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Payload must be an object.' };
  }
  const submissionKind = SUBMISSION_KINDS.includes(payload.submissionKind)
    ? payload.submissionKind
    : 'source_correction';
  const appealTarget = APPEAL_TARGETS.includes(payload.appealTarget)
    ? payload.appealTarget
    : 'source_record';
  const recordId =
    typeof payload.recordId === 'string' && payload.recordId.trim()
      ? payload.recordId.trim().toUpperCase()
      : submissionKind === 'classification_appeal'
        ? 'CASE-CLASSIFICATION'
        : '';

  if (
    recordId !== 'CASE-CLASSIFICATION' &&
    !FOOTPATH_SOURCE_CATALOG.some((r) => r.id === recordId)
  ) {
    return { valid: false, error: 'Select a valid catalog record ID (or classification appeal).' };
  }

  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  if (!CORRECTION_REASONS.includes(reason)) {
    return { valid: false, error: 'Select a valid structured correction or appeal reason.' };
  }

  const note = sanitizePlainText(payload.note || '', {
    max: FOLLOWUP_LIMITS.maxAppealNoteLength,
    multiline: true,
  });
  if (!note || note.length < 8) {
    return {
      valid: false,
      error: 'Provide a concise non-personal explanation (at least 8 characters).',
    };
  }

  const pii = scanForSensitiveInput(note);
  if (pii.hasSensitive) {
    return {
      valid: false,
      error: `Remove personal or sensitive identifiers (${pii.hits.map((h) => h.label).join(', ')}) before sending.`,
    };
  }

  let suggestedUrl = null;
  if (payload.suggestedUrl !== undefined && payload.suggestedUrl !== null && payload.suggestedUrl !== '') {
    const check = normalizeUrlOrNull(payload.suggestedUrl);
    if (!check.ok || !check.url) {
      return {
        valid: false,
        error: 'Suggested official URL must start with https:// and contain no credentials.',
      };
    }
    suggestedUrl = check.url;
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

export function validateReviewTransition(currentOverlay, body, nowIso = new Date().toISOString()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Invalid review decision payload.' };
  }
  const { recordId, action, reason, expectedRevision, correctedUrl, correctedRequirement, correctedLastVerifiedDate } = body;

  const baseRecord = FOOTPATH_SOURCE_CATALOG.find((r) => r.id === recordId);
  if (!baseRecord) {
    return { valid: false, error: 'Unknown catalog recordId.' };
  }
  if (!REVIEW_ACTIONS.includes(action)) {
    return { valid: false, error: `Invalid review action "${action}".` };
  }
  const cleanReason = sanitizePlainText(reason || '', {
    max: FOLLOWUP_LIMITS.maxCorrectionReasonLength,
    multiline: false,
  });
  if (!cleanReason || cleanReason.length < 4) {
    return { valid: false, error: 'Provide a clear audit reason (at least 4 characters).' };
  }

  const pii = scanForSensitiveInput(cleanReason);
  if (pii.hasSensitive) {
    return { valid: false, error: 'Audit reasons must not include personal identifiers.' };
  }

  const currentRev = Number.isInteger(currentOverlay?.revision) ? currentOverlay.revision : 0;
  if (
    expectedRevision !== undefined &&
    (!Number.isSafeInteger(expectedRevision) || expectedRevision !== currentRev)
  ) {
    return { valid: false, conflict: true, error: 'Revision conflict — reload latest review state.' };
  }

  const currentStatus = currentOverlay?.statusOverride || baseRecord.verificationStatus;
  if (currentStatus === 'retired' && action !== 'reopen') {
    return { valid: false, conflict: true, error: 'Retired records must be reopened before editing.' };
  }
  if (currentStatus !== 'retired' && action === 'reopen') {
    return { valid: false, conflict: true, error: 'Only retired records can be reopened.' };
  }

  let nextStatus = currentStatus;
  if (action === 'approve' || action === 'correct') nextStatus = 'verified';
  else if (action === 'needs_correction') nextStatus = 'unverified';
  else if (action === 'retire') nextStatus = 'retired';
  else if (action === 'reopen') nextStatus = 'unverified';

  let nextUrl = currentOverlay?.correctedUrl !== undefined ? currentOverlay.correctedUrl : baseRecord.source.url;
  if (correctedUrl !== undefined && correctedUrl !== '') {
    const check = normalizeUrlOrNull(correctedUrl);
    if (!check.ok) {
      return { valid: false, error: 'correctedUrl must be a valid HTTPS URL (or null).' };
    }
    nextUrl = check.url;
  }

  let nextRequirement = currentOverlay?.correctedRequirement || baseRecord.officialRequirement;
  if (typeof correctedRequirement === 'string' && correctedRequirement.trim()) {
    const cleanReq = sanitizePlainText(correctedRequirement, { max: 800 });
    const reqPii = scanForSensitiveInput(cleanReq);
    if (reqPii.hasSensitive) {
      return { valid: false, error: 'Corrected official requirement must not contain personal data.' };
    }
    nextRequirement = cleanReq;
  }

  let nextVerifiedDate = currentOverlay?.correctedLastVerifiedDate || baseRecord.source.lastVerifiedDate;
  if (correctedLastVerifiedDate !== undefined && correctedLastVerifiedDate !== '') {
    const todayIso = nowIso.slice(0, 10);
    if (!isValidIsoDate(correctedLastVerifiedDate) || correctedLastVerifiedDate > todayIso) {
      return {
        valid: false,
        error: 'correctedLastVerifiedDate must be a valid YYYY-MM-DD date up to today.',
      };
    }
    nextVerifiedDate = correctedLastVerifiedDate;
  }

  if (nextStatus === 'verified' && !nextUrl) {
    return { valid: false, error: 'Cannot approve a record as verified without an HTTPS official URL.' };
  }

  return {
    valid: true,
    nextOverlay: {
      statusOverride: nextStatus,
      revision: currentRev + 1,
      correctedUrl: nextUrl,
      correctedRequirement: nextRequirement,
      correctedLastVerifiedDate: nextVerifiedDate,
      recordVersion: (currentOverlay?.recordVersion || baseRecord.recordVersion || 1) + (action === 'correct' ? 1 : 0),
      pendingFlag: nextStatus === 'unverified',
      lastAction: action,
      lastReason: cleanReason,
      lastReviewedAt: nowIso,
    },
  };
}

export function validateCorrectionResolution(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Invalid correction resolution payload.' };
  }
  const { receiptCode, resolution } = body;
  const rawReason = body.resolutionReason ?? body.reason;
  if (typeof receiptCode !== 'string' || !/^FPR-COR-[A-F0-9]{4}-[A-F0-9]{4}$/.test(receiptCode.trim())) {
    return { valid: false, error: 'Valid correction receiptCode is required.' };
  }
  if (!CORRECTION_RESOLUTIONS.includes(resolution)) {
    return { valid: false, error: 'Invalid resolution outcome.' };
  }
  const cleanReason = sanitizePlainText(rawReason || '', {
    max: FOLLOWUP_LIMITS.maxCorrectionReasonLength,
    multiline: false,
  });
  if (!cleanReason || cleanReason.length < 4) {
    return { valid: false, error: 'Provide a resolution explanation (at least 4 characters).' };
  }
  if (scanForSensitiveInput(cleanReason).hasSensitive) {
    return { valid: false, error: 'Resolution notes must not include personal identifiers.' };
  }
  return {
    valid: true,
    sanitized: {
      receiptCode: receiptCode.trim(),
      resolution,
      resolutionReason: cleanReason,
    },
  };
}

export function computeRecordDiff(before = {}, after = {}) {
  const fields = [
    ['statusOverride', 'verificationStatus'],
    ['correctedUrl', 'source.url'],
    ['correctedRequirement', 'officialRequirement'],
    ['correctedLastVerifiedDate', 'source.lastVerifiedDate'],
    ['recordVersion', 'recordVersion'],
    ['pendingFlag', 'pendingFlag'],
  ];
  const changes = [];
  for (const [key, label] of fields) {
    const prevVal = before?.[key] ?? null;
    const nextVal = after?.[key] ?? null;
    if (prevVal !== nextVal) {
      changes.push({ field: label, before: prevVal, after: nextVal });
    }
  }
  return changes;
}

/**
 * Core Domain Service for Public Bus Service Contract Performance & Missed-Trip Evidence (#3825).
 *
 * Implements:
 * - Jurisdiction-aware schedule & contract lookup with graceful failed-lookup error handling
 * - Official source provenance validation (URL, publication date, verification date, supersession history)
 * - Missing, stale (>180d), and conflicting source identification without inferring fees/deadlines/legal rulings
 * - Duplicate-resistant missed-trip observation logging & corroboration clustering (±15 min window)
 * - Anonymised service-gap summaries & authority reporting (strictly separated from official data)
 * - Human-in-the-loop (HITL) review queue for corrections, conflicts, extracted clauses, and sensitive submissions
 * - Append-only audit history & printable case summary builder
 * - Strict credential & PII guard
 */

import {
  BUS_CONTRACT_RECORDS,
  INITIAL_OBSERVATION_FIXTURES,
  INITIAL_REVIEW_QUEUE_FIXTURES,
  PORTAL_REFERENCE_DATE_ISO,
} from '../data/busContractFixtures.js';
import {
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  NON_INFERENCE_POLICY,
  OBSERVATION_CATEGORIES,
  OBSERVATION_STATUSES,
  RECORD_VERIFICATION_STATUSES,
  REVIEW_ITEM_TYPES,
  REVIEW_QUEUE_STATUSES,
  createBusServiceContractModel,
  createSupersessionEntry,
  hasCompleteDatedSource,
  listUnavailableContractFields,
} from '../data/busContractModels.js';
import { can, getCurrentActor } from './accessControl.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const DUPLICATE_WINDOW_MINUTES = 15;
export const MAX_OBSERVATION_NOTE_LENGTH = 280;
export const MAX_PRIVATE_NOTE_LENGTH = 800;

const CREDENTIAL_PATTERNS = [
  { code: 'JWT_TOKEN', label: 'JWT or bearer token', regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/i },
  { code: 'CREDENTIAL_SECRET', label: 'password, PIN, OTP, or API secret', regex: /\b(password|passcode|pin\s*code|otp|api[_-]?key|secret[_-]?key|auth[_-]?token|bearer\s+[A-Za-z0-9._-]+)\b/i },
  { code: 'PRIVATE_KEY', label: 'private key material', regex: /-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i },
];

const PII_PATTERNS = [
  { code: 'EMAIL', label: 'email address', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  { code: 'PHONE', label: 'phone number', regex: /(?:\+?91[\s-]?)?[6-9]\d{9}\b/ },
  { code: 'AADHAAR', label: '12-digit Aadhaar-like number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', label: 'PAN identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { code: 'PERSONAL_ID_LABEL', label: 'personal pass/ticket/licence/badge number', regex: /\b(pass\s*no|smart\s*card\s*id|ticket\s*id|aadhaar|voter\s*id|driver\s*name|conductor\s*name|badge\s*no)\b/i },
  { code: 'RESIDENTIAL_ADDRESS', label: 'home or flat address', regex: /\b(flat\s*no|house\s*no|h\.?\s*no|door\s*no|my\s*home\s*address)\b/i },
];

/**
 * Scans strings or nested objects for credentials or unnecessary sensitive personal data.
 */
export function detectProhibitedBusPortalData(input) {
  const findings = [];
  const seen = new Set();

  const scanString = (text, fieldName) => {
    if (typeof text !== 'string' || !text.trim()) return;
    for (const rule of [...CREDENTIAL_PATTERNS, ...PII_PATTERNS]) {
      if (rule.regex.test(text)) {
        const key = `${rule.code}:${fieldName}`;
        if (!seen.has(key)) {
          seen.add(key);
          findings.push({
            code: rule.code,
            field: fieldName,
            message: `Remove ${rule.label} from "${fieldName}". Do not enter credentials or personal identifiers.`,
            isCredential: CREDENTIAL_PATTERNS.some((c) => c.code === rule.code),
          });
        }
      }
    }
  };

  const walk = (val, fieldName = 'input', depth = 0) => {
    if (depth > 5 || val === null || val === undefined) return;
    if (typeof val === 'string') {
      scanString(val, fieldName);
      return;
    }
    if (Array.isArray(val)) {
      val.forEach((item, idx) => walk(item, `${fieldName}[${idx}]`, depth + 1));
      return;
    }
    if (typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        if (/^(password|token|secret|aadhaar|pan|email|phone|mobile|fullName|homeAddress)$/i.test(k) && v) {
          findings.push({
            code: 'FORBIDDEN_FIELD',
            field: k,
            message: `Personal or credential field "${k}" is not accepted by this portal.`,
            isCredential: /^(password|token|secret)$/i.test(k),
          });
        } else if (!/^(officialSourceUrl|url|sourceUrl)$/i.test(k)) {
          walk(v, k, depth + 1);
        }
      }
    }
  };

  walk(input);

  return {
    hasProhibited: findings.length > 0,
    hasCredential: findings.some((f) => f.isCredential),
    findings,
    messages: findings.map((f) => f.message),
  };
}

/**
 * Computes days elapsed between two ISO date strings (UTC day granularity).
 */
export function daysBetweenIso(earlierIso, laterIso = PORTAL_REFERENCE_DATE_ISO) {
  if (!earlierIso || !laterIso) return null;
  const start = Date.parse(String(earlierIso).slice(0, 10));
  const end = Date.parse(String(laterIso).slice(0, 10));
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.floor((end - start) / (1000 * 60 * 60 * 24));
}

/**
 * Inspects a schedule/contract record for source completeness, staleness, conflicts, and amendments.
 */
export function inspectContractProvenance(record, referenceDateIso = PORTAL_REFERENCE_DATE_ISO) {
  if (!record) {
    return {
      hasOfficialUrl: false,
      safeSourceUrl: '',
      hasCompleteSource: false,
      isStale: true,
      daysSinceVerification: null,
      hasConflict: false,
      isAmended: false,
      isIncomplete: true,
      unavailableFields: listUnavailableContractFields(null),
      canShowOfficialRules: false,
      uncertaintyReasons: ['No schedule record selected or lookup failed.'],
      badgeType: 'unverified',
      badgeLabel: 'Record Unavailable',
    };
  }

  const safeSourceUrl = safeHttpUrl(record.officialSource?.url || '');
  const hasOfficialUrl = Boolean(safeSourceUrl);
  const completeDatedSource = hasCompleteDatedSource(record);
  const threshold = record.effectiveDates?.stalenessThresholdDays || DEFAULT_STALENESS_THRESHOLD_DAYS;
  const verifiedAt = record.officialSource?.verifiedAt || record.effectiveDates?.lastVerifiedAt;
  const daysSinceVerification = daysBetweenIso(verifiedAt, referenceDateIso);
  const isStale =
    record.status === RECORD_VERIFICATION_STATUSES.STALE_REVERIFICATION_NEEDED ||
    daysSinceVerification === null ||
    daysSinceVerification > threshold;

  const hasConflict =
    record.status === RECORD_VERIFICATION_STATUSES.CONFLICTING_SOURCES ||
    (Array.isArray(record.conflictingSources) && record.conflictingSources.length > 0);

  const isAmended =
    record.status === RECORD_VERIFICATION_STATUSES.AMENDED_ACTIVE ||
    (Array.isArray(record.officialSource?.supersessionHistory) &&
      record.officialSource.supersessionHistory.length > 0);

  const unavailableFields = listUnavailableContractFields(record);
  const isIncomplete =
    record.status === RECORD_VERIFICATION_STATUSES.INCOMPLETE_RECORD ||
    record.status === RECORD_VERIFICATION_STATUSES.UNVERIFIED ||
    !completeDatedSource;

  const uncertaintyReasons = [];
  if (!hasOfficialUrl) uncertaintyReasons.push('Official source URL is missing or invalid.');
  if (!record.officialSource?.publishedAt) uncertaintyReasons.push('Official publication date is missing.');
  if (!verifiedAt) uncertaintyReasons.push('Last human verification date is missing.');
  if (verifiedAt && isStale) {
    uncertaintyReasons.push(
      `Last verified ${daysSinceVerification} days ago (exceeds ${threshold}-day freshness window).`
    );
  }
  if (hasConflict) {
    uncertaintyReasons.push(record.conflictNote || 'Conflicting official notices exist and await human reconciliation.');
  }
  if (unavailableFields.length > 0) {
    uncertaintyReasons.push(
      `Some fields are absent in the source (${unavailableFields.join(', ')}) and are marked unavailable rather than inferred.`
    );
  }

  let badgeType = 'verified';
  let badgeLabel = 'Verified Dated Source';
  if (isIncomplete) {
    badgeType = 'unverified';
    badgeLabel = 'Incomplete / Unverified Record';
  } else if (hasConflict) {
    badgeType = 'conflict';
    badgeLabel = 'Conflicting Official Notices';
  } else if (isStale) {
    badgeType = 'stale';
    badgeLabel = 'Stale — Re-verification Needed';
  } else if (isAmended) {
    badgeType = 'amended';
    badgeLabel = 'Amended Active Notice (Supersession Tracked)';
  }

  // Strictly block displaying verified rule claims when record lacks a dated official source
  const canShowOfficialRules =
    completeDatedSource &&
    record.status !== RECORD_VERIFICATION_STATUSES.UNVERIFIED &&
    record.status !== RECORD_VERIFICATION_STATUSES.INCOMPLETE_RECORD;

  return {
    hasOfficialUrl,
    safeSourceUrl,
    hasCompleteSource: completeDatedSource,
    isStale,
    daysSinceVerification,
    hasConflict,
    isAmended,
    isIncomplete,
    unavailableFields,
    canShowOfficialRules,
    uncertaintyReasons,
    badgeType,
    badgeLabel,
  };
}

/**
 * Jurisdiction-aware schedule & contract lookup with structured failed-lookup support.
 */
export function lookupJurisdictionSchedules({
  records = BUS_CONTRACT_RECORDS,
  state = 'all',
  city = 'all',
  authorityId = 'all',
  query = '',
  status = 'all',
  simulateLookupFailure = false,
  referenceDateIso = PORTAL_REFERENCE_DATE_ISO,
} = {}) {
  if (simulateLookupFailure) {
    return {
      ok: false,
      errorCode: 'LOOKUP_FAILED',
      message:
        'Official schedule lookup failed or timed out. Bundled cached records remain available below, and no missing contract terms have been guessed.',
      records: [],
      facets: extractJurisdictionFacets(records),
    };
  }

  if (!Array.isArray(records)) {
    return {
      ok: false,
      errorCode: 'INVALID_CATALOG',
      message: 'Schedule catalog is unavailable.',
      records: [],
      facets: { states: [], cities: [], authorities: [] },
    };
  }

  const normalizedQuery = String(query || '').trim().toLowerCase();

  const filtered = records.filter((rec) => {
    if (state !== 'all' && rec.geography?.state !== state) return false;
    if (city !== 'all' && rec.geography?.city !== city) return false;
    if (authorityId !== 'all' && rec.authority?.id !== authorityId) return false;
    if (status !== 'all') {
      const prov = inspectContractProvenance(rec, referenceDateIso);
      if (status === 'stale' && !prov.isStale) return false;
      if (status === 'conflict' && !prov.hasConflict) return false;
      if (status === 'incomplete' && !prov.isIncomplete) return false;
      if (status === 'verified' && (!prov.canShowOfficialRules || prov.isStale || prov.hasConflict)) return false;
    }
    if (normalizedQuery) {
      const haystack = [
        rec.routeCode,
        rec.routeName,
        rec.corridorSummary,
        rec.geography?.state,
        rec.geography?.city,
        rec.authority?.name,
        rec.authority?.shortCode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  return {
    ok: true,
    errorCode: null,
    message: filtered.length === 0 ? 'No matching routes found for the selected jurisdiction filters.' : '',
    records: filtered,
    facets: extractJurisdictionFacets(records, state),
  };
}

export function extractJurisdictionFacets(records = BUS_CONTRACT_RECORDS, selectedState = 'all') {
  const states = [...new Set(records.map((r) => r.geography?.state).filter(Boolean))];
  const cities = [
    ...new Set(
      records
        .filter((r) => selectedState === 'all' || r.geography?.state === selectedState)
        .map((r) => r.geography?.city)
        .filter(Boolean)
    ),
  ];
  const authorityMap = new Map();
  for (const r of records) {
    if (r.authority?.id && !authorityMap.has(r.authority.id)) {
      authorityMap.set(r.authority.id, {
        id: r.authority.id,
        name: r.authority.name,
        shortCode: r.authority.shortCode,
      });
    }
  }
  return {
    states,
    cities,
    authorities: [...authorityMap.values()],
  };
}

/**
 * Converts "HH:MM" into minutes since midnight, or null if invalid.
 */
export function parseTimeToMinutes(hhmm) {
  if (typeof hhmm !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function normalizeStopKey(stopText) {
  return String(stopText || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function buildObservationFingerprint(obs = {}) {
  return [
    String(obs.contractId || '').trim().toLowerCase(),
    normalizeStopKey(obs.stopNameOrCluster),
    String(obs.observedDate || '').trim(),
    String(obs.scheduledWindowTime || '').trim(),
    String(obs.categoryId || '').trim().toLowerCase(),
  ].join('|');
}

/**
 * Checks whether a candidate observation duplicates or falls within ±15 min of an existing record.
 */
export function evaluateObservationDuplicate(candidate, existingObservations = []) {
  const candidateFingerprint = buildObservationFingerprint(candidate);
  const candidateMins = parseTimeToMinutes(candidate.scheduledWindowTime);
  const candidateStop = normalizeStopKey(candidate.stopNameOrCluster);

  for (const existing of existingObservations) {
    if (!existing || existing.contractId !== candidate.contractId) continue;
    if (existing.observedDate !== candidate.observedDate) continue;

    if (existing.fingerprint && existing.fingerprint === candidateFingerprint) {
      return {
        isDuplicate: true,
        matchType: 'EXACT_FINGERPRINT',
        matchedObservation: existing,
        reason: `An identical observation for ${existing.routeCode} at "${existing.stopNameOrCluster}" (${existing.scheduledWindowTime}) already exists.`,
      };
    }

    const existingStop = normalizeStopKey(existing.stopNameOrCluster);
    const existingMins = parseTimeToMinutes(existing.scheduledWindowTime);
    if (
      candidateStop &&
      existingStop === candidateStop &&
      existing.categoryId === candidate.categoryId &&
      candidateMins !== null &&
      existingMins !== null &&
      Math.abs(candidateMins - existingMins) <= DUPLICATE_WINDOW_MINUTES
    ) {
      return {
        isDuplicate: true,
        matchType: 'NEAR_WINDOW_DUPLICATE',
        matchedObservation: existing,
        reason: `An observation for the same stop and category was logged within ±${DUPLICATE_WINDOW_MINUTES} minutes (${existing.scheduledWindowTime}). Corroborate it instead of creating a duplicate.`,
      };
    }
  }

  return {
    isDuplicate: false,
    matchType: null,
    matchedObservation: null,
    reason: '',
  };
}

/**
 * Validates a citizen missed-trip observation draft without accepting credentials or PII.
 */
export function validateObservationInput(input = {}) {
  const errors = [];
  if (!input.contractId || !String(input.contractId).trim()) {
    errors.push('Select a route or jurisdiction record first.');
  }
  const stop = sanitizePlainText(input.stopNameOrCluster || '', 120).trim();
  if (stop.length < 3) {
    errors.push('Enter a bus stop name or corridor landmark (at least 3 characters).');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.observedDate || '').trim())) {
    errors.push('Enter a valid observation date (YYYY-MM-DD).');
  }
  if (parseTimeToMinutes(input.scheduledWindowTime) === null) {
    errors.push('Enter the scheduled bus time in HH:MM 24-hour format.');
  }
  const wait = Number(input.actualWaitMinutes);
  if (!Number.isFinite(wait) || wait < 1 || wait > 360) {
    errors.push('Enter observed wait duration between 1 and 360 minutes.');
  }
  if (!OBSERVATION_CATEGORIES.some((c) => c.id === input.categoryId)) {
    errors.push('Choose a valid service-gap category.');
  }
  const note = sanitizePlainText(input.note || '', MAX_OBSERVATION_NOTE_LENGTH);
  const piiCheck = detectProhibitedBusPortalData({
    stopNameOrCluster: stop,
    note,
    distinctReason: input.distinctReason || '',
  });
  if (piiCheck.hasProhibited) {
    errors.push(...piiCheck.messages);
  }
  return {
    isValid: errors.length === 0,
    errors,
    sanitized: {
      contractId: String(input.contractId || '').trim(),
      stopNameOrCluster: stop,
      observedDate: String(input.observedDate || '').trim(),
      scheduledWindowTime: String(input.scheduledWindowTime || '').trim(),
      actualWaitMinutes: Math.round(wait),
      categoryId: input.categoryId,
      note,
    },
  };
}

/**
 * Creates a duplicate-resistant observation or corroborates an existing matching cluster.
 * @param {Object} params
 * @returns {{ ok: boolean, outcome: 'created'|'corroborated'|'duplicate_warning'|'validation_error', observations: Array, auditEvent: Object|null, duplicateCheck?: Object, errors?: Array }}
 */
export function recordMissedTripObservation({
  input,
  contract,
  existingObservations = [],
  resolutionMode = 'warn', // 'warn' | 'corroborate' | 'new_distinct'
  distinctReason = '',
  nowIso = new Date().toISOString(),
} = {}) {
  const validation = validateObservationInput({ ...input, distinctReason });
  if (!validation.isValid) {
    return {
      ok: false,
      outcome: 'validation_error',
      errors: validation.errors,
      observations: existingObservations,
      auditEvent: null,
    };
  }

  const candidate = {
    ...validation.sanitized,
    routeCode: contract?.routeCode || 'UNLISTED',
    jurisdictionId: contract?.geography?.id || 'geo-unlisted',
  };

  const duplicateCheck = evaluateObservationDuplicate(candidate, existingObservations);
  if (duplicateCheck.isDuplicate) {
    if (resolutionMode === 'corroborate') {
      const targetId = duplicateCheck.matchedObservation.id;
      const updated = existingObservations.map((obs) => {
        if (obs.id !== targetId) return obs;
        const nextCount = (obs.corroborationCount || 1) + 1;
        return {
          ...obs,
          corroborationCount: nextCount,
          status: OBSERVATION_STATUSES.CORROBORATED_CLUSTER,
          uncertaintyLabel: `Preliminary citizen observation (${nextCount} independent rider logs; unverified by transport authority)`,
          lastCorroboratedAt: nowIso,
        };
      });
      return {
        ok: true,
        outcome: 'corroborated',
        observations: updated,
        duplicateCheck,
        auditEvent: createAuditHistoryEntry({
          action: 'OBSERVATION_CORROBORATED',
          targetId,
          actorRole: 'citizen',
          summary: `Corroborated existing observation cluster on ${candidate.routeCode} (${duplicateCheck.matchType}).`,
          timestamp: nowIso,
        }),
      };
    }

    if (resolutionMode !== 'new_distinct' || sanitizePlainText(distinctReason, 160).trim().length < 10) {
      return {
        ok: false,
        outcome: 'duplicate_warning',
        duplicateCheck,
        errors: [
          duplicateCheck.reason,
          resolutionMode === 'new_distinct'
            ? 'Provide a short reason (at least 10 characters) explaining why this is a separate trip or opposite direction.'
            : '',
        ].filter(Boolean),
        observations: existingObservations,
        auditEvent: null,
      };
    }
  }

  const id = `obs-${Date.parse(nowIso) || 0}-${existingObservations.length + 1}`;
  const newRecord = {
    id,
    contractId: candidate.contractId,
    jurisdictionId: candidate.jurisdictionId,
    routeCode: candidate.routeCode,
    stopNameOrCluster: candidate.stopNameOrCluster,
    observedDate: candidate.observedDate,
    scheduledWindowTime: candidate.scheduledWindowTime,
    actualWaitMinutes: candidate.actualWaitMinutes,
    categoryId: candidate.categoryId,
    status: OBSERVATION_STATUSES.RECORDED_OBSERVATION,
    corroborationCount: 1,
    note: candidate.note,
    distinctReason: resolutionMode === 'new_distinct' ? sanitizePlainText(distinctReason, 160).trim() : null,
    fingerprint: buildObservationFingerprint(candidate),
    createdAt: nowIso,
    isUserSubmitted: true,
    isVerifiedByAuthority: false,
    uncertaintyLabel: 'Single unverified user observation',
    sensitiveFlagged: false,
  };

  return {
    ok: true,
    outcome: 'created',
    observation: newRecord,
    observations: [newRecord, ...existingObservations],
    auditEvent: createAuditHistoryEntry({
      action: 'OBSERVATION_RECORDED',
      targetId: id,
      actorRole: 'citizen',
      summary: `Logged non-personal missed-trip observation for ${candidate.routeCode} at ${candidate.stopNameOrCluster}.`,
      timestamp: nowIso,
    }),
  };
}

/**
 * Generates anonymised service-gap summaries per route & category,
 * keeping official schedule metrics strictly separated from citizen observations.
 */
export function buildAnonymisedServiceGapSummary({
  contracts = BUS_CONTRACT_RECORDS,
  observations = INITIAL_OBSERVATION_FIXTURES,
  referenceDateIso = PORTAL_REFERENCE_DATE_ISO,
} = {}) {
  const safeObs = Array.isArray(observations) ? observations : [];
  const contractMap = new Map((contracts || []).map((c) => [c.id, c]));

  const byRouteMap = new Map();
  for (const obs of safeObs) {
    // Exclude unredacted sensitive-flagged items from public anonymised counts until reviewed
    if (obs.sensitiveFlagged && !obs.sensitiveRedacted) continue;

    const contract = contractMap.get(obs.contractId);
    const key = obs.contractId || obs.routeCode || 'unknown';
    if (!byRouteMap.has(key)) {
      const prov = inspectContractProvenance(contract, referenceDateIso);
      byRouteMap.set(key, {
        contractId: key,
        routeCode: contract?.routeCode || obs.routeCode || 'UNLISTED',
        routeName: contract?.routeName || 'Unlisted Route',
        jurisdictionLabel: contract?.geography?.label || 'Unlisted Jurisdiction',
        authorityName: contract?.authority?.name || 'Unverified Authority',
        officialDataStatus: prov.badgeLabel,
        officialPeakHeadwayMins: prov.canShowOfficialRules ? contract?.publishedHeadwayPeakMins ?? null : null,
        officialSourceUrl: prov.safeSourceUrl || null,
        officialPublishedAt: contract?.officialSource?.publishedAt || null,
        observationEventsCount: 0,
        totalCorroboratedReports: 0,
        waitMinutesSum: 0,
        maxObservedWaitMins: 0,
        categoryCounts: {},
        stopClusters: new Set(),
        uncertaintyStatement:
          'Citizen observation aggregate (unverified by authority; not a determination of contract breach or penalty).',
      });
    }

    const bucket = byRouteMap.get(key);
    const weight = Math.max(1, Number(obs.corroborationCount) || 1);
    bucket.observationEventsCount += 1;
    bucket.totalCorroboratedReports += weight;
    bucket.waitMinutesSum += Number(obs.actualWaitMinutes) || 0;
    bucket.maxObservedWaitMins = Math.max(bucket.maxObservedWaitMins, Number(obs.actualWaitMinutes) || 0);
    bucket.categoryCounts[obs.categoryId] = (bucket.categoryCounts[obs.categoryId] || 0) + weight;
    if (obs.stopNameOrCluster) bucket.stopClusters.add(obs.stopNameOrCluster);
  }

  const routeSummaries = [...byRouteMap.values()].map((item) => ({
    contractId: item.contractId,
    routeCode: item.routeCode,
    routeName: item.routeName,
    jurisdictionLabel: item.jurisdictionLabel,
    authorityName: item.authorityName,
    officialDataStatus: item.officialDataStatus,
    officialPeakHeadwayMins: item.officialPeakHeadwayMins,
    officialSourceUrl: item.officialSourceUrl,
    officialPublishedAt: item.officialPublishedAt,
    observationEventsCount: item.observationEventsCount,
    totalCorroboratedReports: item.totalCorroboratedReports,
    averageObservedWaitMins:
      item.observationEventsCount > 0 ? Math.round(item.waitMinutesSum / item.observationEventsCount) : null,
    maxObservedWaitMins: item.maxObservedWaitMins,
    categoryCounts: item.categoryCounts,
    affectedStopsCount: item.stopClusters.size,
    uncertaintyStatement: item.uncertaintyStatement,
  }));

  return {
    generatedAt: referenceDateIso,
    anonymised: true,
    containsPersonalData: false,
    nonInferencePolicy: NON_INFERENCE_POLICY.noLegalConclusion,
    totalClusters: safeObs.length,
    totalCorroboratedLogs: routeSummaries.reduce((acc, r) => acc + r.totalCorroboratedReports, 0),
    routeSummaries,
  };
}

/**
 * Validates and submits a human-review queue item for:
 * - source_correction
 * - source_conflict
 * - extracted_clause
 * - sensitive_submission
 */
export function submitHumanReviewItem({
  input = {},
  existingQueue = INITIAL_REVIEW_QUEUE_FIXTURES,
  actor = getCurrentActor(),
  nowIso = new Date().toISOString(),
} = {}) {
  if (input.website_trap && String(input.website_trap).trim().length > 0) {
    return {
      ok: false,
      errors: ['Submission blocked by automated spam check.'],
      queue: existingQueue,
      auditEvent: null,
    };
  }

  const itemType = Object.values(REVIEW_ITEM_TYPES).includes(input.itemType)
    ? input.itemType
    : REVIEW_ITEM_TYPES.SOURCE_CORRECTION;

  const errors = [];
  const title = sanitizePlainText(input.title || '', 140).trim();
  const summary = sanitizePlainText(input.summary || '', 500).trim();
  const extractedClauseText = sanitizePlainText(input.extractedClauseText || '', 400).trim();
  const safeUrl = safeHttpUrl(input.officialSourceUrl || '');

  if (title.length < 6) errors.push('Provide a brief summary title (at least 6 characters).');
  if (summary.length < 12) errors.push('Provide clear details (at least 12 characters).');

  if (
    itemType === REVIEW_ITEM_TYPES.SOURCE_CORRECTION ||
    itemType === REVIEW_ITEM_TYPES.SOURCE_CONFLICT ||
    itemType === REVIEW_ITEM_TYPES.EXTRACTED_CLAUSE
  ) {
    if (!safeUrl) {
      errors.push('Official source URL (http/https) is required for corrections, conflicts, and extracted clauses.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.sourcePublishedAt || '').trim())) {
      errors.push('Official source publication date (YYYY-MM-DD) is required.');
    }
  }

  if (itemType === REVIEW_ITEM_TYPES.EXTRACTED_CLAUSE && extractedClauseText.length < 10) {
    errors.push('Provide the exact quoted clause excerpt (at least 10 characters) from the dated source.');
  }

  const piiCheck = detectProhibitedBusPortalData({
    title,
    summary,
    extractedClauseText,
  });

  // Credentials are always rejected outright; non-credential personal info in non-sensitive types is rejected.
  if (piiCheck.hasCredential) {
    errors.push(...piiCheck.messages);
  } else if (piiCheck.hasProhibited && itemType !== REVIEW_ITEM_TYPES.SENSITIVE_SUBMISSION) {
    errors.push(...piiCheck.messages);
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      queue: existingQueue,
      auditEvent: null,
    };
  }

  const id = `rev-${Date.parse(nowIso) || 0}-${existingQueue.length + 1}`;
  const item = {
    id,
    itemType,
    contractId: String(input.contractId || 'unlisted').trim(),
    routeCode: sanitizePlainText(input.routeCode || 'UNLISTED', 32),
    title,
    summary,
    officialSourceUrl: safeUrl || null,
    sourcePublishedAt: input.sourcePublishedAt ? String(input.sourcePublishedAt).trim() : null,
    effectiveFrom: input.effectiveFrom ? String(input.effectiveFrom).trim() : null,
    extractedClauseText: itemType === REVIEW_ITEM_TYPES.EXTRACTED_CLAUSE ? extractedClauseText : null,
    sensitiveRedactionNeeded: itemType === REVIEW_ITEM_TYPES.SENSITIVE_SUBMISSION || piiCheck.hasProhibited,
    status: REVIEW_QUEUE_STATUSES.PENDING_REVIEW,
    submittedAt: nowIso,
    submittedByRole: actor?.role || 'citizen',
    reviewerNotes: null,
    decidedAt: null,
  };

  return {
    ok: true,
    item,
    queue: [item, ...existingQueue],
    auditEvent: createAuditHistoryEntry({
      action: 'HUMAN_REVIEW_QUEUED',
      targetId: id,
      actorRole: actor?.role || 'citizen',
      summary: `Queued ${itemType} for human review on ${item.routeCode}: "${title}".`,
      timestamp: nowIso,
    }),
  };
}

/**
 * Resolves a human review item (admin/reviewer RBAC enforced).
 * When approving a source_correction or resolving a source_conflict, records supersession history.
 */
export function decideHumanReviewItem({
  itemId,
  decision, // 'approve' | 'clarify' | 'reject' | 'resolve_conflict' | 'redact_and_approve'
  reviewerNotes = '',
  queue = INITIAL_REVIEW_QUEUE_FIXTURES,
  contracts = BUS_CONTRACT_RECORDS,
  actor = getCurrentActor(),
  nowIso = new Date().toISOString(),
} = {}) {
  const hasPermission =
    actor?.role === 'admin' ||
    can('sourceConflicts.review', actor) ||
    can('legalSources.review', actor);

  if (!hasPermission) {
    return {
      ok: false,
      errors: ['Human reviewer / administrator permission is required to finalize review decisions.'],
      queue,
      contracts,
      auditEvent: null,
    };
  }

  const target = queue.find((q) => q.id === itemId);
  if (!target) {
    return {
      ok: false,
      errors: ['Review item not found.'],
      queue,
      contracts,
      auditEvent: null,
    };
  }

  const cleanNotes = sanitizePlainText(reviewerNotes, 300).trim();
  if (cleanNotes.length < 5) {
    return {
      ok: false,
      errors: ['Provide a short reviewer rationale (at least 5 characters) for the audit log.'],
      queue,
      contracts,
      auditEvent: null,
    };
  }

  const statusMap = {
    approve: REVIEW_QUEUE_STATUSES.APPROVED_PUBLISHED,
    clarify: REVIEW_QUEUE_STATUSES.NEEDS_CLARIFICATION,
    reject: REVIEW_QUEUE_STATUSES.REJECTED_UNSUBSTANTIATED,
    resolve_conflict: REVIEW_QUEUE_STATUSES.CONFLICT_RESOLVED,
    redact_and_approve: REVIEW_QUEUE_STATUSES.APPROVED_PUBLISHED,
  };
  const nextStatus = statusMap[decision];
  if (!nextStatus) {
    return {
      ok: false,
      errors: ['Unsupported review decision action.'],
      queue,
      contracts,
      auditEvent: null,
    };
  }

  const nextQueue = queue.map((q) =>
    q.id === itemId
      ? {
          ...q,
          status: nextStatus,
          reviewerNotes: cleanNotes,
          decidedAt: nowIso,
          decidedByRole: actor?.role || 'admin',
          sensitiveRedactionNeeded: decision === 'redact_and_approve' ? false : q.sensitiveRedactionNeeded,
        }
      : q
  );

  // If approving a correction/conflict/clause linked to a contract, update contract verification & supersession history
  let nextContracts = contracts;
  if (
    (decision === 'approve' || decision === 'resolve_conflict') &&
    target.contractId &&
    Array.isArray(contracts)
  ) {
    nextContracts = contracts.map((c) => {
      if (c.id !== target.contractId) return c;
      const verifiedDate = nowIso.slice(0, 10);
      const priorEntry = createSupersessionEntry({
        version: `${(c.officialSource?.supersessionHistory?.length || 0) + 1}.0`,
        documentRef: c.officialSource?.documentRef || c.id,
        sourceUrl: c.officialSource?.url,
        publishedAt: c.officialSource?.publishedAt,
        verifiedAt: c.officialSource?.verifiedAt,
        effectiveFrom: c.effectiveDates?.effectiveFrom,
        effectiveTo: verifiedDate,
        supersededById: target.id,
        changeSummary: `Human review (${decision}): ${cleanNotes}`,
        amendedFields: [target.itemType],
      });

      return createBusServiceContractModel({
        ...c,
        status:
          decision === 'resolve_conflict'
            ? RECORD_VERIFICATION_STATUSES.AMENDED_ACTIVE
            : c.status === RECORD_VERIFICATION_STATUSES.STALE_REVERIFICATION_NEEDED
              ? RECORD_VERIFICATION_STATUSES.VERIFIED_OFFICIAL
              : c.status,
        conflictNote: decision === 'resolve_conflict' ? null : c.conflictNote,
        conflictingSources: decision === 'resolve_conflict' ? [] : c.conflictingSources,
        slaBenchmarkNote:
          target.itemType === REVIEW_ITEM_TYPES.EXTRACTED_CLAUSE && target.extractedClauseText
            ? `${c.slaBenchmarkNote ? `${c.slaBenchmarkNote} ` : ''}[Human-Verified Clause]: ${target.extractedClauseText}`
            : c.slaBenchmarkNote,
        effectiveDates: {
          ...c.effectiveDates,
          lastVerifiedAt: verifiedDate,
          publishedAt: target.sourcePublishedAt || c.effectiveDates?.publishedAt,
          effectiveFrom: target.effectiveFrom || c.effectiveDates?.effectiveFrom || verifiedDate,
        },
        officialSource: {
          ...c.officialSource,
          url: target.officialSourceUrl || c.officialSource?.url,
          publishedAt: target.sourcePublishedAt || c.officialSource?.publishedAt,
          verifiedAt: verifiedDate,
          supersessionHistory: [...(c.officialSource?.supersessionHistory || []), priorEntry],
        },
      });
    });
  }

  return {
    ok: true,
    queue: nextQueue,
    contracts: nextContracts,
    auditEvent: createAuditHistoryEntry({
      action: `HUMAN_REVIEW_${decision.toUpperCase()}`,
      targetId: itemId,
      actorRole: actor?.role || 'admin',
      summary: `${nextStatus} on ${target.routeCode}: ${cleanNotes}`,
      timestamp: nowIso,
    }),
  };
}

export function createAuditHistoryEntry({
  action,
  targetId,
  actorRole = 'citizen',
  summary,
  timestamp = new Date().toISOString(),
}) {
  return {
    id: `aud-${Date.parse(timestamp) || 0}-${Math.random().toString(36).slice(2, 6)}`,
    action: sanitizePlainText(action, 64),
    targetId: sanitizePlainText(targetId, 64),
    actorRole: sanitizePlainText(actorRole, 32),
    summary: sanitizePlainText(summary, 280),
    timestamp,
  };
}

/**
 * Builds a structured, printable, non-PII case summary & authority dossier.
 */
export function buildPrintableCaseSummary({
  contract,
  observations = [],
  checklistState = {},
  privateNotes = '',
  auditHistory = [],
  referenceDateIso = PORTAL_REFERENCE_DATE_ISO,
} = {}) {
  const provenance = inspectContractProvenance(contract, referenceDateIso);
  const routeObservations = observations.filter(
    (o) => !contract || o.contractId === contract.id
  );
  const summary = buildAnonymisedServiceGapSummary({
    contracts: contract ? [contract] : [],
    observations: routeObservations,
    referenceDateIso,
  });

  const cleanNotes = sanitizePlainText(privateNotes || '', MAX_PRIVATE_NOTE_LENGTH).trim();
  const lines = [
    'PUBLIC BUS SERVICE CONTRACT PERFORMANCE & MISSED-TRIP EVIDENCE SUMMARY',
    `Generated: ${referenceDateIso} (Anonymised — No Personal Identifiers or Credentials)`,
    '',
    '1. OFFICIAL PUBLISHED RECORD (DATED SOURCE)',
    `   Route: ${contract ? `${contract.routeCode} — ${contract.routeName}` : 'No route selected'}`,
    `   Jurisdiction: ${contract?.geography?.label || 'Unknown'}`,
    `   Authority: ${contract?.authority?.name || 'Unverified'}`,
    `   Verification Status: ${provenance.badgeLabel}`,
    `   Official Source URL: ${provenance.safeSourceUrl || 'Unavailable — no valid official URL'}`,
    `   Publication Date: ${contract?.officialSource?.publishedAt || 'Unavailable'}`,
    `   Last Verified Date: ${contract?.officialSource?.verifiedAt || 'Not verified'}`,
    `   Effective From: ${contract?.effectiveDates?.effectiveFrom || 'Unknown'}`,
    `   Published Peak Headway: ${
      provenance.canShowOfficialRules && contract?.publishedHeadwayPeakMins !== null
        ? `${contract.publishedHeadwayPeakMins} mins`
        : 'Unavailable / Not stated in verified source'
    }`,
    `   SLA / Penalty / Redress Deadline: ${
      provenance.canShowOfficialRules && contract?.penaltyOrFeeClause
        ? contract.penaltyOrFeeClause
        : 'Not stated in verified public source — never inferred'
    }`,
  ];

  if (provenance.uncertaintyReasons.length > 0) {
    lines.push('   Uncertainty / Data Quality Notices:');
    provenance.uncertaintyReasons.forEach((reason) => lines.push(`     - ${reason}`));
  }

  lines.push(
    '',
    '2. CITIZEN OBSERVATIONS (PRELIMINARY & SEPARATE FROM OFFICIAL RECORDS)',
    `   Clustered Observation Entries: ${routeObservations.length}`,
    `   Total Corroborated Rider Logs: ${summary.totalCorroboratedLogs}`
  );

  routeObservations.slice(0, 10).forEach((obs, idx) => {
    lines.push(
      `   [${idx + 1}] ${obs.observedDate} ${obs.scheduledWindowTime} | Stop: ${obs.stopNameOrCluster} | Wait: ${obs.actualWaitMinutes}m | Corroborations: ${obs.corroborationCount || 1} | Status: ${obs.status}`
    );
  });

  const completedChecks = Object.entries(checklistState || {})
    .filter(([, checked]) => checked === true)
    .map(([id]) => id);
  lines.push('', `3. PREPARATION CHECKLIST COMPLETED ITEMS: ${completedChecks.length}`);
  if (cleanNotes) {
    lines.push('', '4. PRIVATE LOCAL EVIDENCE NOTES (SANITIZED)', `   ${cleanNotes}`);
  }
  lines.push(
    '',
    `5. AUDIT TRAIL ENTRIES RECORDED: ${auditHistory.length}`,
    '',
    `NON-INFERENCE NOTICE: ${NON_INFERENCE_POLICY.noLegalConclusion}`
  );

  return {
    generatedAt: referenceDateIso,
    contractId: contract?.id || null,
    provenance,
    summary,
    routeObservations,
    completedCheckCount: completedChecks.length,
    auditCount: auditHistory.length,
    plainText: lines.join('\n'),
  };
}

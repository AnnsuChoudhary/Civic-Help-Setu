/**
 * Deterministic workflow engine for Public Transport Fare Revision &
 * Passenger Entitlement Change Explainer (#3824).
 *
 * Guarantees:
 * - Zero fabricated fees, concessions, deadlines, or legal conclusions.
 * - Explicit detection of missing, stale (>180 days), conflicting, and duplicate records.
 * - Strict separation between official records, provisional extracted clauses, and
 *   unverified user-submitted observations.
 * - PII and credential rejection before storage or submission.
 * - All relative imports use explicit `.js` extensions for plain Node ESM compatibility.
 */

import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import {
  FARE_RECORD_STATUSES,
  isOfficialHttpsUrl,
  isValidIsoDate,
  MAX_NOTE_LENGTH,
  MAX_OBSERVATION_LENGTH,
  NON_DETERMINATION_NOTICE,
  OBSERVATION_KIND_IDS,
  OFFICIAL_VS_COMMUNITY_NOTICE,
  REVIEW_STATUSES,
  REVIEW_TARGET_TYPES,
  STALE_VERIFICATION_DAYS,
} from '../data/fareRevisionContract.js';
import { FARE_REVISION_RECORDS } from '../data/fareRevisionRecords.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const SENSITIVE_PATTERNS = Object.freeze([
  { id: 'AADHAAR_NUMBER', label: '12-digit Aadhaar-like number', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { id: 'PAN_NUMBER', label: 'PAN identifier', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { id: 'PHONE_NUMBER', label: 'phone number', regex: /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/ },
  { id: 'EMAIL_ADDRESS', label: 'email address', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  { id: 'JWT_TOKEN', label: 'auth/bearer token', regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i },
  { id: 'CREDENTIAL_SECRET', label: 'password, OTP, PIN, or secret', regex: /\b(?:password|passcode|otp|cvv|mpin|pin\s*code|secret\s*key)\b\s*[:=-]?\s*[a-z0-9@#$%!_-]{3,}/i },
  { id: 'UPI_OR_BANK', label: 'UPI ID or bank/card number', regex: /\b[a-z0-9._-]{2,}@(?:okaxis|okicici|oksbi|okhdfcbank|ybl|paytm|upi)\b/i },
  { id: 'PASS_SERIAL_NUMBER', label: 'smartcard or pass serial number', regex: /\b(?:smart\s*card|pass|ticket|card)\s*(?:no|number|id|serial|#)\s*[:=-]?\s*[a-z0-9-]{6,}/i },
]);

export function cleanSafeText(value, maxLength = MAX_OBSERVATION_LENGTH) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function detectSensitiveOrCredentialInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { detected: false, matchedRules: [] };
  }
  const matchedRules = SENSITIVE_PATTERNS.filter((pattern) => pattern.regex.test(text)).map((p) => ({
    id: p.id,
    label: p.label,
  }));
  return {
    detected: matchedRules.length > 0,
    matchedRules,
  };
}

export function computeDaysSince(isoDate, nowMs = Date.now()) {
  if (!isValidIsoDate(isoDate)) return null;
  const parsedMs = Date.parse(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(parsedMs)) return null;
  return Math.floor((nowMs - parsedMs) / MS_PER_DAY);
}

export function evaluateFareRecordHealth(record, nowMs = Date.now()) {
  if (!record || typeof record !== 'object') {
    return {
      effectiveStatus: FARE_RECORD_STATUSES.MISSING,
      isStale: false,
      isConflicting: false,
      isIncomplete: true,
      canRelyOnAmounts: false,
      daysSinceVerification: null,
      missingFields: ['record'],
      pendingClauseCount: 0,
      uncertaintyReasons: ['Record data is missing or unreadable.'],
    };
  }

  const missingFields = [];
  if (!record.sourceUrl) missingFields.push('sourceUrl');
  if (!isValidIsoDate(record.dates?.publicationDate)) missingFields.push('publicationDate');
  if (!isValidIsoDate(record.dates?.effectiveDate)) missingFields.push('effectiveDate');
  if (!isValidIsoDate(record.dates?.verificationDate)) missingFields.push('verificationDate');

  const slabsWithMissing = (record.fareSlabs || []).filter(
    (s) => s.previousFareInr === null || s.revisedFareInr === null
  );
  if (slabsWithMissing.length > 0) {
    missingFields.push('fareSlabs.partialAmounts');
  }

  const daysSinceVerification = computeDaysSince(record.dates?.verificationDate, nowMs);
  const isStale =
    record.status === FARE_RECORD_STATUSES.STALE ||
    (daysSinceVerification !== null && daysSinceVerification > STALE_VERIFICATION_DAYS);
  const isConflicting =
    record.status === FARE_RECORD_STATUSES.CONFLICTING ||
    Boolean(record.conflictDetails?.requiresHumanReview);

  let effectiveStatus = record.status;
  if (isConflicting) {
    effectiveStatus = FARE_RECORD_STATUSES.CONFLICTING;
  } else if (record.status === FARE_RECORD_STATUSES.UNVERIFIED || !isValidIsoDate(record.dates?.verificationDate)) {
    effectiveStatus = FARE_RECORD_STATUSES.UNVERIFIED;
  } else if (isStale) {
    effectiveStatus = FARE_RECORD_STATUSES.STALE;
  }

  const pendingClauseCount = (record.extractedClauses || []).filter(
    (c) => c.reviewStatus === REVIEW_STATUSES.PENDING_REVIEW || c.reviewStatus === REVIEW_STATUSES.DISPUTED
  ).length;

  const uncertaintyReasons = [];
  if (isConflicting) {
    uncertaintyReasons.push(
      record.conflictDetails?.summary ||
        'Conflicting official circulars detected; human review is required before treating any figure as authoritative.'
    );
  }
  if (effectiveStatus === FARE_RECORD_STATUSES.UNVERIFIED) {
    uncertaintyReasons.push(
      'Official dated fare-revision rule has not been verified yet; missing fares and concessions are intentionally blank.'
    );
  }
  if (isStale) {
    uncertaintyReasons.push(
      `Last verification (${record.dates?.verificationDate || 'unknown'}) is more than ${STALE_VERIFICATION_DAYS} days old. Re-check the issuing authority before relying on these figures.`
    );
  }
  if (slabsWithMissing.length > 0) {
    uncertaintyReasons.push(
      `${slabsWithMissing.length} route/zone slab(s) lack verified before/after amounts and are shown as unavailable.`
    );
  }
  if (pendingClauseCount > 0) {
    uncertaintyReasons.push(
      `${pendingClauseCount} extracted notice clause(s) are pending human review and must not be treated as binding rules.`
    );
  }

  const canRelyOnAmounts =
    (effectiveStatus === FARE_RECORD_STATUSES.VERIFIED ||
      effectiveStatus === FARE_RECORD_STATUSES.AMENDED) &&
    !isStale &&
    !isConflicting;

  return {
    effectiveStatus,
    isStale,
    isConflicting,
    isIncomplete: missingFields.length > 0,
    canRelyOnAmounts,
    daysSinceVerification,
    missingFields,
    pendingClauseCount,
    uncertaintyReasons,
  };
}

export function detectDuplicateFareRecords(records = FARE_REVISION_RECORDS) {
  if (!Array.isArray(records)) {
    return { canonicalRecords: [], duplicates: [], duplicateIds: [] };
  }
  const seenKeys = new Map();
  const canonicalRecords = [];
  const duplicates = [];

  for (const record of records) {
    if (!record || typeof record !== 'object') continue;
    if (record.duplicateOfId) {
      duplicates.push({
        duplicateId: record.id,
        canonicalId: record.duplicateOfId,
        reason: 'Explicit duplicateOfId reference',
      });
      continue;
    }
    const key = [
      record.authority?.id || 'unknown-auth',
      record.noticeNumber || record.title || record.id,
      record.dates?.effectiveDate || 'no-effective-date',
    ].join('::').toLowerCase();

    if (seenKeys.has(key)) {
      duplicates.push({
        duplicateId: record.id,
        canonicalId: seenKeys.get(key),
        reason: 'Matching authority, notice number, and effective date',
      });
      continue;
    }
    seenKeys.set(key, record.id);
    canonicalRecords.push(record);
  }

  return {
    canonicalRecords,
    duplicates,
    duplicateIds: duplicates.map((d) => d.duplicateId),
  };
}

export function compareFareSlabs(record, nowMs = Date.now()) {
  if (!record || !Array.isArray(record.fareSlabs)) return [];
  const health = evaluateFareRecordHealth(record, nowMs);

  return record.fareSlabs.map((slab) => {
    const hasPrev = typeof slab.previousFareInr === 'number' && Number.isFinite(slab.previousFareInr);
    const hasRev = typeof slab.revisedFareInr === 'number' && Number.isFinite(slab.revisedFareInr);
    const hasCompleteNumbers = hasPrev && hasRev;

    // Never compute or imply a binding delta when record is unverified/conflicting or numbers are missing
    const canComputeDelta =
      hasCompleteNumbers &&
      health.effectiveStatus !== FARE_RECORD_STATUSES.UNVERIFIED &&
      health.effectiveStatus !== FARE_RECORD_STATUSES.CONFLICTING;

    const deltaInr = canComputeDelta ? slab.revisedFareInr - slab.previousFareInr : null;
    const deltaPercent =
      canComputeDelta && slab.previousFareInr > 0
        ? Math.round(((slab.revisedFareInr - slab.previousFareInr) / slab.previousFareInr) * 1000) / 10
        : null;

    let reliabilityLabel = 'Verified dated slab';
    if (health.isConflicting) {
      reliabilityLabel = 'Conflicting circular — delta withheld pending human review';
    } else if (!hasCompleteNumbers) {
      reliabilityLabel = 'Incomplete — amount unavailable (not inferred)';
    } else if (health.isStale) {
      reliabilityLabel = 'Stale (>180 days) — re-verify before travel';
    } else if (health.effectiveStatus === FARE_RECORD_STATUSES.UNVERIFIED) {
      reliabilityLabel = 'Unverified — amounts unavailable';
    }

    return {
      ...slab,
      deltaInr,
      deltaPercent,
      hasCompleteNumbers,
      reliabilityLabel,
      isUnverifiedOrMissing: !hasCompleteNumbers || !health.canRelyOnAmounts,
    };
  });
}

export function evaluateConcessionRules(record, passengerGroup = 'all', nowMs = Date.now()) {
  if (!record || !Array.isArray(record.concessions)) return [];
  const health = evaluateFareRecordHealth(record, nowMs);

  return record.concessions
    .filter((c) => passengerGroup === 'all' || c.passengerGroup === passengerGroup)
    .map((rule) => {
      const hasMissingCore = !rule.discountSummary || !rule.eligibilityDocs;
      const isStaleOrConflict =
        health.isStale ||
        health.isConflicting ||
        rule.status === FARE_RECORD_STATUSES.STALE ||
        rule.status === FARE_RECORD_STATUSES.CONFLICTING;
      const isUnverified =
        rule.status === FARE_RECORD_STATUSES.UNVERIFIED ||
        health.effectiveStatus === FARE_RECORD_STATUSES.UNVERIFIED;

      return {
        ...rule,
        isComplete: !hasMissingCore && !isUnverified && !isStaleOrConflict,
        displayStatus: isUnverified
          ? FARE_RECORD_STATUSES.UNVERIFIED
          : health.isConflicting || rule.status === FARE_RECORD_STATUSES.CONFLICTING
            ? FARE_RECORD_STATUSES.CONFLICTING
            : health.isStale || rule.status === FARE_RECORD_STATUSES.STALE
              ? FARE_RECORD_STATUSES.STALE
              : rule.status,
        uncertaintyNote:
          rule.uncertaintyNote ||
          (hasMissingCore
            ? 'Concession terms are incomplete in the reviewed notice; verify at the operator counter.'
            : null),
      };
    });
}

export function buildSupersessionTimeline(record) {
  if (!record || !record.dates) return [];
  const history = Array.isArray(record.dates.amendmentHistory) ? [...record.dates.amendmentHistory] : [];
  return history.sort((a, b) => {
    const left = a.effectiveDate || a.publicationDate || '';
    const right = b.effectiveDate || b.publicationDate || '';
    return left.localeCompare(right);
  });
}

export function lookupFareRevisions(filters = {}, records = FARE_REVISION_RECORDS, nowMs = Date.now()) {
  if (!Array.isArray(records)) {
    return {
      ok: false,
      errorCode: 'LOOKUP_UNAVAILABLE',
      errorMessage: 'Fare revision records could not be loaded.',
      records: [],
      duplicates: [],
      lookupState: 'error',
    };
  }

  const { canonicalRecords, duplicates } = detectDuplicateFareRecords(records);
  const stateFilter = filters.state || 'all';
  const modeFilter = filters.mode || 'all';
  const authorityFilter = filters.authorityId || 'all';
  const categoryFilter = filters.category || 'all';
  const passengerGroupFilter = filters.passengerGroup || 'all';
  const queryText = cleanSafeText(filters.query || '', 120).toLowerCase();

  if (queryText && detectSensitiveOrCredentialInput(queryText).detected) {
    return {
      ok: false,
      errorCode: 'SENSITIVE_QUERY_BLOCKED',
      errorMessage: 'Search query cannot include personal identifiers, phone numbers, or credentials.',
      records: [],
      duplicates,
      lookupState: 'error',
    };
  }

  const matched = canonicalRecords
    .filter((rec) => {
      if (stateFilter !== 'all' && rec.geography?.state !== stateFilter) return false;
      if (modeFilter !== 'all' && rec.authority?.mode !== modeFilter) return false;
      if (authorityFilter !== 'all' && rec.authority?.id !== authorityFilter) return false;
      if (categoryFilter !== 'all' && rec.category !== categoryFilter) return false;
      if (
        passengerGroupFilter !== 'all' &&
        !(rec.concessions || []).some((c) => c.passengerGroup === passengerGroupFilter)
      ) {
        return false;
      }
      if (!queryText) return true;
      const haystack = [
        rec.title,
        rec.plainTitle,
        rec.noticeNumber,
        rec.authority?.name,
        rec.authority?.shortCode,
        rec.geography?.state,
        rec.geography?.city,
        rec.geography?.zoneOrCorridor,
        rec.geography?.routeScope,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(queryText);
    })
    .map((rec) => ({
      ...rec,
      health: evaluateFareRecordHealth(rec, nowMs),
    }));

  const coveredStates = new Set(canonicalRecords.map((r) => r.geography?.state).filter(Boolean));

  return {
    ok: true,
    records: matched,
    totalCanonicalCount: canonicalRecords.length,
    duplicates,
    duplicateCount: duplicates.length,
    coveredStatesCount: coveredStates.size,
    totalStatesAndUts: INDIAN_STATES_AND_UTS.length,
    lookupState: matched.length > 0 ? 'found' : 'empty_coverage_gap',
    nonDeterminationNotice: NON_DETERMINATION_NOTICE,
    officialVsCommunityNotice: OFFICIAL_VS_COMMUNITY_NOTICE,
  };
}

export function validateMismatchSubmission(body, records = FARE_REVISION_RECORDS, today = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Submission payload must be a JSON object.'], containsSensitiveSignal: false };
  }
  if (body.website_trap) {
    errors.push('Automated submission rejected.');
  }

  const allowedFields = new Set([
    'observationKind',
    'recordId',
    'state',
    'city',
    'authorityId',
    'routeOrZoneLabel',
    'observedDetail',
    'officialSourceUrl',
    'sourceDate',
    'effectiveDate',
    'conflictWithRecordId',
    'website_trap',
  ]);
  if (Object.keys(body).some((k) => !allowedFields.has(k))) {
    errors.push('Unexpected submission fields are not accepted.');
  }

  if (!OBSERVATION_KIND_IDS.includes(body.observationKind)) {
    errors.push('Select a valid mismatch or correction category.');
  }
  if (typeof body.state !== 'string' || !INDIAN_STATES_AND_UTS.includes(body.state)) {
    errors.push('Select a valid State or Union Territory.');
  }

  const routeOrZoneLabel = cleanSafeText(body.routeOrZoneLabel || '', 120);
  if (routeOrZoneLabel.length < 3) {
    errors.push('Route, corridor, or zone label must be at least 3 characters.');
  }

  const observedDetail = cleanSafeText(body.observedDetail || '', MAX_OBSERVATION_LENGTH);
  if (observedDetail.length < 15) {
    errors.push('Observation description must be between 15 and 1000 characters.');
  }

  const linkedRecord = body.recordId && body.recordId !== 'coverage-gap'
    ? records.find((r) => r.id === body.recordId) || null
    : null;

  if (body.recordId && body.recordId !== 'coverage-gap' && !linkedRecord) {
    errors.push('Referenced fare revision record was not found.');
  }

  const requiresOfficialUrl = body.observationKind === 'source_correction' || Boolean(body.officialSourceUrl);
  if (requiresOfficialUrl) {
    const allowedHosts = linkedRecord?.authority?.allowedHosts || [];
    if (!isOfficialHttpsUrl(body.officialSourceUrl, allowedHosts)) {
      errors.push('Official source URL must use HTTPS and belong to a verified government or operator domain.');
    }
    if (!isValidIsoDate(body.sourceDate) || body.sourceDate > today) {
      errors.push('A valid official source publication date (not in the future) is required.');
    }
  }
  if (body.effectiveDate && !isValidIsoDate(body.effectiveDate)) {
    errors.push('Effective date must be a valid YYYY-MM-DD calendar date.');
  }

  const combinedText = [
    observedDetail,
    routeOrZoneLabel,
    typeof body.city === 'string' ? body.city : '',
    typeof body.officialSourceUrl === 'string' ? body.officialSourceUrl : '',
  ].join('\n');

  const sensitiveScan = detectSensitiveOrCredentialInput(combinedText);
  if (sensitiveScan.detected) {
    errors.push(
      `Personal identifiers or credentials (${sensitiveScan.matchedRules.map((r) => r.label).join(', ')}) are strictly forbidden and cannot be submitted.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    containsSensitiveSignal: sensitiveScan.detected,
    matchedSensitiveRules: sensitiveScan.matchedRules,
  };
}

export function createAuditEntry({
  action,
  targetType,
  targetId,
  fromStatus = null,
  toStatus,
  actorRole = 'moderator',
  note = '',
  timestamp = new Date().toISOString(),
}) {
  const safeTargetType = REVIEW_TARGET_TYPES.includes(targetType) ? targetType : 'correction';
  return {
    auditId: `audit-${Date.parse(timestamp) || Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    actorRole: cleanSafeText(String(actorRole), 60) || 'moderator',
    action: cleanSafeText(String(action), 60) || 'human_review',
    targetType: safeTargetType,
    targetId: cleanSafeText(String(targetId), 100),
    fromStatus,
    toStatus,
    note: cleanSafeText(String(note || ''), 300),
  };
}

export function applyHumanReviewDecision(
  submission,
  decision,
  {
    reviewerRole = 'moderator',
    reviewerNote = '',
    targetType = 'correction',
    nowIso = new Date().toISOString(),
  } = {}
) {
  const allowedDecisions = [
    REVIEW_STATUSES.APPROVED,
    REVIEW_STATUSES.NEEDS_VERIFICATION,
    REVIEW_STATUSES.DISPUTED,
    REVIEW_STATUSES.REJECTED,
    REVIEW_STATUSES.DISMISSED,
  ];
  if (!submission || typeof submission !== 'object') {
    throw new Error('Submission item is required for human review.');
  }
  if (!allowedDecisions.includes(decision)) {
    throw new Error(`Invalid review decision: ${decision}`);
  }
  const cleanNote = cleanSafeText(reviewerNote, 300);
  if (detectSensitiveOrCredentialInput(cleanNote).detected) {
    throw new Error('Reviewer note cannot contain personal identifiers or credentials.');
  }

  const fromStatus = submission.reviewStatus || submission.status || REVIEW_STATUSES.PENDING_REVIEW;
  const auditEntry = createAuditEntry({
    action: 'human_review_decision',
    targetType,
    targetId: submission.id || 'unknown',
    fromStatus,
    toStatus: decision,
    actorRole: reviewerRole,
    note: cleanNote,
    timestamp: nowIso,
  });

  const existingHistory = Array.isArray(submission.auditHistory) ? submission.auditHistory : [];
  return {
    ...submission,
    status: decision,
    reviewStatus: decision,
    reviewedAt: nowIso,
    reviewerNote: cleanNote,
    // Official records remain unchanged until a reviewed dataset release incorporates approved sources.
    publishedToOfficialCatalog: false,
    auditHistory: [...existingHistory, auditEntry],
  };
}

export function buildPrintableCaseSummary({
  record,
  health,
  slabs = [],
  concessions = [],
  checklistCompleted = {},
  checklistItems = [],
  privateNotes = '',
  generatedDate = new Date().toISOString().slice(0, 10),
}) {
  const safeNotes = cleanSafeText(privateNotes, MAX_NOTE_LENGTH);
  const noteScan = detectSensitiveOrCredentialInput(safeNotes);
  const sanitizedNotes = noteScan.detected
    ? '[REDACTED FROM SUMMARY: sensitive identifier detected in local notes]'
    : safeNotes;

  const checkedLabels = checklistItems
    .filter(([key]) => checklistCompleted[key] === true)
    .map(([, label]) => label);

  const lines = [
    'PUBLIC TRANSPORT FARE REVISION & ENTITLEMENT CASE SUMMARY',
    `Generated Date: ${generatedDate}`,
    `Disclaimer: ${NON_DETERMINATION_NOTICE}`,
    '',
  ];

  if (record) {
    lines.push(
      `Authority: ${record.authority?.name || 'Unknown'} (${record.authority?.mode || 'unknown'})`,
      `Jurisdiction: ${record.geography?.city || ''}, ${record.geography?.state || ''} — ${record.geography?.zoneOrCorridor || ''}`,
      `Notice Number: ${record.noticeNumber || 'Unavailable'}`,
      `Official Source URL: ${record.sourceUrl || 'Unavailable'}`,
      `Publication Date: ${record.dates?.publicationDate || 'Unavailable'} | Effective Date: ${record.dates?.effectiveDate || 'Unavailable'} | Last Verified: ${record.dates?.verificationDate || 'Unverified'}`,
      `Verification Status: ${health?.effectiveStatus || record.status}`
    );
    if (health?.uncertaintyReasons?.length) {
      lines.push('', 'Uncertainty & Review Flags:');
      health.uncertaintyReasons.forEach((reason) => lines.push(`- ${reason}`));
    }
    if (slabs.length) {
      lines.push('', 'Fare Revision Comparison (Official Records):');
      slabs.forEach((s) => {
        const prev = s.previousFareInr !== null ? `Rs ${s.previousFareInr}` : 'Unavailable';
        const rev = s.revisedFareInr !== null ? `Rs ${s.revisedFareInr}` : 'Unavailable';
        const delta = s.deltaInr !== null ? ` (${s.deltaInr >= 0 ? '+' : ''}Rs ${s.deltaInr})` : '';
        lines.push(`- ${s.zoneOrStageLabel} [${s.serviceTier}]: ${prev} -> ${rev}${delta} · ${s.reliabilityLabel}`);
      });
    }
    if (concessions.length) {
      lines.push('', 'Concession Rules:');
      concessions.forEach((c) => {
        lines.push(`- ${c.title} [${c.displayStatus}]: ${c.discountSummary || 'Unavailable — verify with operator'}`);
      });
    }
  } else {
    lines.push('Selected Record: None / Lookup gap (no official rule assumed).');
  }

  lines.push('', `Verification Checklist Completed (${checkedLabels.length}/${checklistItems.length}):`);
  if (checkedLabels.length) {
    checkedLabels.forEach((label) => lines.push(`[x] ${label}`));
  } else {
    lines.push('- No checklist items marked yet.');
  }

  if (sanitizedNotes) {
    lines.push('', 'Passenger Case Notes (Device-Local):', sanitizedNotes);
  }

  return {
    generatedDate,
    sanitizedNotes,
    checkedCount: checkedLabels.length,
    totalChecklistCount: checklistItems.length,
    plainText: lines.join('\n'),
  };
}

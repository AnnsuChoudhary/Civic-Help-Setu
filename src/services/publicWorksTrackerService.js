/**
 * Public Works Tender-to-Completion Citizen Milestone Transparency Tracker Service (#3827).
 *
 * Implements:
 * - Jurisdiction-aware lookup & filtering across tender awards, work orders, and milestones
 * - Deterministic missing-data, staleness, duplicate-record, and source-conflict detection
 * - Strict non-inference guardrails (no invented deadlines, fees, statuses, or legal conclusions)
 * - Supersession history tracking for amended notices / corrigenda
 * - Clear separation of official source-linked records vs. citizen observations
 * - PII & credential rejection + sensitive-submission quarantine
 * - Human review workflow (correction, conflict, extracted_clause, sensitive_submission)
 * - Hash-linked audit history and neutral printable case summary generation
 */

import {
  DEFAULT_REFERENCE_DATE,
  DEFAULT_STALENESS_DAYS,
  JURISDICTION_PROFILES,
  OBSERVATION_CONDITIONS,
  PUBLIC_WORKS_GLOSSARY,
  RAW_PUBLIC_WORKS_FIXTURES,
  REVIEW_DECISIONS,
  REVIEW_TYPES,
  TENDER_STATUSES,
  WORK_ORDER_STATUSES,
  buildSourceProvenance,
} from '../data/publicWorksTrackerData.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { sha256Hex, canonicalStringify } from './privacyIntegrityService.js';

export const ALLOWED_HUMAN_REVIEWERS = Object.freeze([
  'civic_reviewer',
  'auditor',
  'maintainer',
  'admin',
]);

const HARD_BLOCK_PATTERNS = Object.freeze([
  { code: 'JWT_TOKEN', label: 'authentication token', regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i },
  { code: 'CREDENTIAL_FIELD', label: 'password/OTP/secret', regex: /\b(?:password|passcode|otp|secret_?key|auth_?token|api_?key|bearer)\b\s*[:=]?\s*\S+/i },
  { code: 'PRIVATE_KEY', label: 'private key', regex: /-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i },
  { code: 'AADHAAR', label: '12-digit Aadhaar-like number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', label: 'PAN identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { code: 'EMAIL', label: 'email address', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  { code: 'PHONE', label: 'phone number', regex: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/ },
  { code: 'RAW_BASE64', label: 'raw embedded binary document', regex: /data:application\/(?:pdf|octet-stream);base64,[A-Za-z0-9+/=]{60,}/i },
]);

const SENSITIVE_CLAIM_PATTERNS = Object.freeze([
  /\b(?:house\s*no\.?|flat\s*no\.?|door\s*no\.?|apartment\s*\d+)\b/i,
  /\b(?:bribe|kickback|corrupt|embezzle|fraudster)\b/i,
  /\b(?:personal\s+mobile|home\s+address|private\s+residence)\b/i,
]);

/**
 * Inspects user-entered text for prohibited credentials, PII, or sensitive claims.
 */
export function detectSensitiveOrCredentialInput(text) {
  const value = String(text || '');
  for (const pattern of HARD_BLOCK_PATTERNS) {
    if (pattern.regex.test(value)) {
      return {
        blocked: true,
        requiresHumanReview: false,
        code: pattern.code,
        reason: `Input contains prohibited ${pattern.label}. Never enter credentials, OTPs, Aadhaar, PAN, emails, or phone numbers.`,
      };
    }
  }
  const hasSensitiveClaim = SENSITIVE_CLAIM_PATTERNS.some((re) => re.test(value));
  return {
    blocked: false,
    requiresHumanReview: hasSensitiveClaim,
    code: hasSensitiveClaim ? 'SENSITIVE_CLAIM_FLAGGED' : null,
    reason: hasSensitiveClaim
      ? 'Observation mentions a sensitive allegation or fine-grained residence detail and must pass human redaction review before public display.'
      : null,
  };
}

function daysBetweenIsoDates(olderIso, newerIso) {
  if (!olderIso || !newerIso) return null;
  const olderMs = Date.parse(`${olderIso}T00:00:00Z`);
  const newerMs = Date.parse(`${newerIso}T00:00:00Z`);
  if (Number.isNaN(olderMs) || Number.isNaN(newerMs)) return null;
  return Math.floor((newerMs - olderMs) / 86400000);
}

/**
 * Computes duplicate tender/work-order mappings across all records in the dataset.
 */
export function detectDuplicateWorks(records = RAW_PUBLIC_WORKS_FIXTURES) {
  const list = Array.isArray(records) ? records : [];
  const byTender = new Map();
  const byWorkOrder = new Map();

  for (const rec of list) {
    const tRef = String(rec?.tenderRef || '').trim().toUpperCase();
    const wRef = String(rec?.workOrderRef || '').trim().toUpperCase();
    if (tRef) {
      if (!byTender.has(tRef)) byTender.set(tRef, []);
      byTender.get(tRef).push(rec.projectId);
    }
    if (wRef) {
      if (!byWorkOrder.has(wRef)) byWorkOrder.set(wRef, []);
      byWorkOrder.get(wRef).push(rec.projectId);
    }
  }

  const duplicatesByProjectId = new Map();
  for (const rec of list) {
    const tRef = String(rec?.tenderRef || '').trim().toUpperCase();
    const wRef = String(rec?.workOrderRef || '').trim().toUpperCase();
    const siblingIds = new Set([
      ...(tRef ? byTender.get(tRef) || [] : []),
      ...(wRef ? byWorkOrder.get(wRef) || [] : []),
    ]);
    siblingIds.delete(rec.projectId);
    duplicatesByProjectId.set(rec.projectId, Array.from(siblingIds));
  }
  return duplicatesByProjectId;
}

/**
 * Evaluates a public work record for missing fields, staleness, duplicates,
 * unverified clauses, and source conflicts — without inventing missing values.
 */
export function analyzeRecordCompletenessAndConflicts(
  record,
  {
    referenceDate = DEFAULT_REFERENCE_DATE,
    stalenessDays = DEFAULT_STALENESS_DAYS,
    duplicateProjectIds = [],
  } = {}
) {
  if (!record || typeof record !== 'object') {
    return {
      missingFields: ['record'],
      isStale: true,
      daysSinceVerification: null,
      conflicts: [],
      duplicateProjectIds: [],
      pendingClauseCount: 0,
      spendAnalysis: {
        comparable: false,
        notice: 'Record unavailable; spend cannot be evaluated.',
      },
      nonInferenceNotices: ['Record is missing; no status, deadline, or fee can be inferred.'],
      hasWarnings: true,
    };
  }

  const missingFields = [];
  const nonInferenceNotices = [];
  const dates = record.effectiveDates || {};

  if (!record.tenderRef) missingFields.push('tenderRef');
  if (!record.workOrderRef) {
    missingFields.push('workOrderRef');
    nonInferenceNotices.push(
      'Missing Work Order reference: tender award alone does not confirm site work authorization.'
    );
  }
  if (!record.contractorDisplayName) {
    missingFields.push('contractorDisplayName');
  }
  if (!dates.publicationDate) {
    missingFields.push('effectiveDates.publicationDate');
  }
  if (!dates.verificationDate) {
    missingFields.push('effectiveDates.verificationDate');
  }
  if (!dates.expectedCompletionDate) {
    missingFields.push('effectiveDates.expectedCompletionDate');
    nonInferenceNotices.push(
      'Completion deadline is not published in the official source; do not assume overdue status or statutory penalty.'
    );
  }

  const unverifiedMilestones = (record.milestones || []).filter(
    (m) => !m.verificationDate || m.status === 'unverified'
  );
  if (unverifiedMilestones.length > 0) {
    missingFields.push(`milestones.verificationDate (${unverifiedMilestones.length})`);
  }

  if (!Array.isArray(record.officialSources) || record.officialSources.length === 0) {
    missingFields.push('officialSources');
    nonInferenceNotices.push('No dated official source URL is attached; record provenance is incomplete.');
  }

  const daysSinceVerification = daysBetweenIsoDates(dates.verificationDate, referenceDate);
  const isStale =
    daysSinceVerification === null || daysSinceVerification > stalenessDays;
  if (isStale) {
    nonInferenceNotices.push(
      daysSinceVerification === null
        ? 'Verification date is missing; record freshness cannot be confirmed.'
        : `Last official verification was ${daysSinceVerification} days ago (> ${stalenessDays}-day threshold); site status may have changed.`
    );
  }

  const conflicts = Array.isArray(record.sourceConflicts) ? [...record.sourceConflicts] : [];
  if (
    dates.effectiveDate &&
    dates.actualCompletionDate &&
    dates.actualCompletionDate < dates.effectiveDate
  ) {
    conflicts.push({
      conflictId: `auto-${record.projectId}-date-order`,
      field: 'actualCompletionDate',
      description: 'Actual completion date precedes the work-order effective date in source metadata.',
      sourceIds: [],
      severity: 'high',
      resolved: false,
    });
  }
  if (
    record.status?.workOrderStatus === WORK_ORDER_STATUSES.COMPLETED &&
    (record.milestones || []).some((m) => m.status === 'disputed' || m.status === 'delayed')
  ) {
    conflicts.push({
      conflictId: `auto-${record.projectId}-status-mismatch`,
      field: 'workOrderStatus',
      description: 'Work order is marked completed while at least one milestone remains disputed or delayed.',
      sourceIds: [],
      severity: 'medium',
      resolved: false,
    });
  }

  if (conflicts.some((c) => !c.resolved)) {
    nonInferenceNotices.push(
      'Unresolved source conflict detected: conflicting dates or statuses require human review before citing.'
    );
  }

  if (duplicateProjectIds.length > 0) {
    nonInferenceNotices.push(
      `Possible duplicate record (${duplicateProjectIds.join(', ')}) shares the same tender/work-order reference; do not double-count sanctioned budgets.`
    );
  }

  const pendingClauseCount = (record.extractedClauses || []).filter(
    (cl) => cl.verificationStatus !== 'verified_clause'
  ).length;
  if (pendingClauseCount > 0) {
    nonInferenceNotices.push(
      `${pendingClauseCount} extracted clause(s) are pending human verification and must not be treated as confirmed obligations.`
    );
  }

  let spendAnalysis;
  if (
    record.spendScopeComparable &&
    typeof record.sanctionedAmountInr === 'number' &&
    record.sanctionedAmountInr > 0 &&
    typeof record.disbursedAmountInr === 'number' &&
    record.disbursedAmountInr >= 0
  ) {
    spendAnalysis = {
      comparable: true,
      sanctionedAmountInr: record.sanctionedAmountInr,
      disbursedAmountInr: record.disbursedAmountInr,
      utilizationPercent: Number(
        ((record.disbursedAmountInr / record.sanctionedAmountInr) * 100).toFixed(1)
      ),
      notice: null,
    };
  } else {
    spendAnalysis = {
      comparable: false,
      sanctionedAmountInr: record.sanctionedAmountInr ?? null,
      disbursedAmountInr: record.disbursedAmountInr ?? null,
      utilizationPercent: null,
      notice:
        record.spendComparisonNote ||
        'Spend comparison omitted: sanctioned and disbursed scopes are incomplete or non-comparable.',
    };
  }

  const hasWarnings =
    missingFields.length > 0 ||
    isStale ||
    conflicts.some((c) => !c.resolved) ||
    duplicateProjectIds.length > 0 ||
    pendingClauseCount > 0;

  return {
    missingFields,
    isStale,
    daysSinceVerification,
    conflicts,
    duplicateProjectIds,
    pendingClauseCount,
    spendAnalysis,
    nonInferenceNotices,
    hasWarnings,
  };
}

/**
 * Returns a clean initial workspace state seeded from fixtures.
 */
export function createInitialTrackerState(records = RAW_PUBLIC_WORKS_FIXTURES) {
  const safeRecords = Array.isArray(records) ? records : [];
  const observations = [];
  const reviewQueue = [];
  const auditHistory = [
    {
      auditId: 'aud-seed-001',
      timestamp: '2026-12-05T09:00:00Z',
      actorRole: 'civic_reviewer',
      actionType: 'verified_official_sources',
      projectId: 'PW-KA-MYS-2026-508',
      summary: 'Verified Completion Certificate CC-2026-W18-19 and Defect Liability Period clause.',
      entryHash: sha256Hex('aud-seed-001|PW-KA-MYS-2026-508|2026-12-05'),
    },
  ];

  for (const rec of safeRecords) {
    if (Array.isArray(rec.seedObservations)) {
      for (const obs of rec.seedObservations) {
        observations.push({ ...obs });
      }
    }
    if (Array.isArray(rec.seedReviewItems)) {
      for (const rev of rec.seedReviewItems) {
        reviewQueue.push({ ...rev });
      }
    }
  }

  return {
    records: safeRecords.map((r) => ({
      ...r,
      officialSources: [...(r.officialSources || [])],
      supersessionHistory: [...(r.supersessionHistory || [])],
      extractedClauses: [...(r.extractedClauses || [])],
      milestones: [...(r.milestones || [])],
      sourceConflicts: [...(r.sourceConflicts || [])],
    })),
    observations,
    reviewQueue,
    auditHistory,
  };
}

/**
 * Lists and filters public works with attached completeness/conflict/duplicate analysis.
 */
export function listPublicWorks({
  jurisdiction = 'all',
  authorityId = 'all',
  categoryId = 'all',
  status = 'all',
  search = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
  records = RAW_PUBLIC_WORKS_FIXTURES,
  simulateFailure = false,
} = {}) {
  if (simulateFailure) {
    throw new Error('Official public works lookup service is temporarily unavailable.');
  }
  if (!Array.isArray(records)) {
    throw new Error('Invalid public works dataset format.');
  }

  const dupMap = detectDuplicateWorks(records);
  const query = sanitizePlainText(search, { max: 120, multiline: false }).toLowerCase();

  return records
    .filter((rec) => {
      if (jurisdiction !== 'all' && rec.geography?.jurisdictionCode !== jurisdiction) return false;
      if (authorityId !== 'all' && rec.authority?.authorityId !== authorityId) return false;
      if (categoryId !== 'all' && rec.category?.categoryId !== categoryId) return false;
      if (status !== 'all' && rec.status?.workOrderStatus !== status) return false;
      if (query) {
        const hay = [
          rec.projectId,
          rec.title,
          rec.tenderRef,
          rec.workOrderRef,
          rec.geography?.wardLabel,
          rec.authority?.shortName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    })
    .map((rec) => ({
      ...rec,
      jurisdictionProfile: JURISDICTION_PROFILES[rec.geography?.jurisdictionCode] || null,
      health: analyzeRecordCompletenessAndConflicts(rec, {
        referenceDate,
        duplicateProjectIds: dupMap.get(rec.projectId) || [],
      }),
    }));
}

/**
 * Looks up a single public work by projectId, tenderRef, or workOrderRef.
 * Returns structured failure states for invalid input, missing records, or lookup outage.
 */
export function lookupPublicWorkById(
  rawIdentifier,
  {
    records = RAW_PUBLIC_WORKS_FIXTURES,
    referenceDate = DEFAULT_REFERENCE_DATE,
    simulateFailure = false,
  } = {}
) {
  if (simulateFailure) {
    return {
      ok: false,
      errorCode: 'LOOKUP_UNAVAILABLE',
      message: 'Public works registry lookup failed due to upstream source unavailability. Retry or inspect cached local records.',
      record: null,
    };
  }

  const cleanId = sanitizePlainText(rawIdentifier, { max: 80, multiline: false }).trim();
  if (!cleanId || cleanId.length < 3 || !/^[A-Za-z0-9/_-]+$/.test(cleanId)) {
    return {
      ok: false,
      errorCode: 'INVALID_IDENTIFIER',
      message: 'Enter a valid alphanumeric Project ID, Tender Ref, or Work Order Ref (at least 3 characters).',
      record: null,
    };
  }

  const needle = cleanId.toLowerCase();
  const list = Array.isArray(records) ? records : [];
  const match = list.find(
    (rec) =>
      rec.projectId?.toLowerCase() === needle ||
      rec.tenderRef?.toLowerCase() === needle ||
      rec.workOrderRef?.toLowerCase() === needle
  );

  if (!match) {
    return {
      ok: false,
      errorCode: 'RECORD_NOT_FOUND',
      message: `No public work record matched "${cleanId}". Missing results do not confirm absence of a local work; verify on the state procurement portal.`,
      record: null,
    };
  }

  const dupMap = detectDuplicateWorks(list);
  return {
    ok: true,
    errorCode: null,
    message: null,
    record: {
      ...match,
      jurisdictionProfile: JURISDICTION_PROFILES[match.geography?.jurisdictionCode] || null,
      health: analyzeRecordCompletenessAndConflicts(match, {
        referenceDate,
        duplicateProjectIds: dupMap.get(match.projectId) || [],
      }),
    },
  };
}

/**
 * Applies an amended official notice / corrigendum to a project without erasing prior versions.
 */
export function applyAmendedNotice(
  state,
  {
    projectId,
    newSourceId,
    title,
    sourceUrl,
    publicationDate,
    verificationDate,
    summary,
    changedFields = [],
    updatedExpectedCompletionDate = null,
    actorRole = 'maintainer',
  }
) {
  if (!ALLOWED_HUMAN_REVIEWERS.includes(actorRole)) {
    throw new Error('Unauthorized role: only verified maintainers or reviewers may apply official amendments.');
  }
  const safeUrl = safeHttpUrl(sourceUrl);
  if (!safeUrl) {
    throw new Error('Valid http(s) official source URL is required for an amended notice.');
  }
  if (!publicationDate || !/^\d{4}-\d{2}-\d{2}$/.test(publicationDate)) {
    throw new Error('Valid YYYY-MM-DD publication date is required.');
  }
  const cleanSummary = sanitizePlainText(summary, { max: 400, multiline: false });
  if (cleanSummary.length < 8) {
    throw new Error('Amendment summary must be at least 8 characters.');
  }

  const targetIndex = (state.records || []).findIndex((r) => r.projectId === projectId);
  if (targetIndex === -1) {
    throw new Error(`Project "${projectId}" not found for amendment.`);
  }

  const target = state.records[targetIndex];
  const latestSource =
    target.officialSources[target.officialSources.length - 1] || null;
  const generatedSourceId = newSourceId || `src-${projectId}-amd-${target.officialSources.length + 1}`;
  const docHash = sha256Hex(
    canonicalStringify({ projectId, generatedSourceId, safeUrl, publicationDate, cleanSummary })
  );

  const newSource = buildSourceProvenance({
    sourceId: generatedSourceId,
    title: sanitizePlainText(title, { max: 180, multiline: false }) || 'Official Corrigendum',
    url: safeUrl,
    authorityId: target.authority?.authorityId,
    publicationDate,
    verificationDate: verificationDate || publicationDate,
    documentHash: docHash,
    supersedesSourceId: latestSource?.sourceId || null,
  });

  const existingHistory = [...(target.supersessionHistory || [])];
  if (existingHistory.length === 0 && latestSource) {
    existingHistory.push({
      version: 1,
      sourceId: latestSource.sourceId,
      publishedAt: latestSource.publicationDate,
      status: 'superseded',
      supersededBy: generatedSourceId,
      supersededAt: publicationDate,
      summary: `Prior notice "${latestSource.title}" superseded by ${generatedSourceId}.`,
      changedFields: [...changedFields],
    });
  } else {
    for (let i = 0; i < existingHistory.length; i += 1) {
      if (existingHistory[i].status === 'active') {
        existingHistory[i] = {
          ...existingHistory[i],
          status: 'superseded',
          supersededBy: generatedSourceId,
          supersededAt: publicationDate,
        };
      }
    }
  }

  existingHistory.push({
    version: existingHistory.length + 1,
    sourceId: generatedSourceId,
    publishedAt: publicationDate,
    status: 'active',
    supersededBy: null,
    supersededAt: null,
    summary: cleanSummary,
    changedFields: [...changedFields],
  });

  const updatedRecord = {
    ...target,
    status: {
      ...target.status,
      tenderStatus: TENDER_STATUSES.AMENDED,
    },
    effectiveDates: {
      ...target.effectiveDates,
      amendedAt: publicationDate,
      verificationDate: verificationDate || target.effectiveDates?.verificationDate || publicationDate,
      expectedCompletionDate:
        updatedExpectedCompletionDate || target.effectiveDates?.expectedCompletionDate || null,
    },
    officialSources: [...target.officialSources, newSource],
    supersessionHistory: existingHistory,
  };

  const nextRecords = [...state.records];
  nextRecords[targetIndex] = updatedRecord;

  const auditEntry = {
    auditId: `aud-${Date.now()}-${state.auditHistory.length + 1}`,
    timestamp: new Date().toISOString(),
    actorRole,
    actionType: 'official_amendment_recorded',
    projectId,
    summary: `Recorded amended notice ${generatedSourceId} superseding ${latestSource?.sourceId || 'prior version'}.`,
    entryHash: sha256Hex(`${projectId}|${generatedSourceId}|${publicationDate}`),
  };

  return {
    ...state,
    records: nextRecords,
    auditHistory: [auditEntry, ...state.auditHistory],
  };
}

/**
 * Submits a citizen field observation strictly separate from official records.
 * Credentials/PII are rejected; sensitive claims are quarantined into human review.
 */
export function submitCitizenObservation(
  state,
  {
    projectId,
    observedDate,
    condition,
    corridorNote,
    flagSensitiveForReview = false,
  }
) {
  const exists = (state.records || []).some((r) => r.projectId === projectId);
  if (!exists) {
    throw new Error('Selected public work record does not exist.');
  }
  if (!observedDate || !/^\d{4}-\d{2}-\d{2}$/.test(observedDate)) {
    throw new Error('Observation date must use YYYY-MM-DD format.');
  }
  if (!OBSERVATION_CONDITIONS.includes(condition)) {
    throw new Error('Select a valid site observation category.');
  }
  const cleanNote = sanitizePlainText(corridorNote, { max: 400, multiline: false });
  if (cleanNote.length < 10) {
    throw new Error('Observation note must be between 10 and 400 characters.');
  }

  const guard = detectSensitiveOrCredentialInput(cleanNote);
  if (guard.blocked) {
    throw new Error(guard.reason);
  }

  const needsHumanReview = Boolean(flagSensitiveForReview || guard.requiresHumanReview);
  const observationId = `obs-${Date.now()}-${(state.observations || []).length + 1}`;
  const observation = {
    observationId,
    projectId,
    observedDate,
    condition,
    corridorNote: cleanNote,
    recordOrigin: 'citizen_observation',
    uncertaintyLabel: needsHumanReview
      ? 'Quarantined — Sensitive Submission Pending Human Redaction Review'
      : 'Citizen-Submitted — Unverified Field Observation',
    reviewStatus: needsHumanReview ? 'pending_human_review' : 'unverified_public',
  };

  let nextReviewQueue = [...(state.reviewQueue || [])];
  let nextAudit = [...(state.auditHistory || [])];

  if (needsHumanReview) {
    const reviewItem = {
      reviewId: `rev-sens-${Date.now()}-${nextReviewQueue.length + 1}`,
      projectId,
      reviewType: REVIEW_TYPES.SENSITIVE_SUBMISSION,
      title: `Sensitive citizen observation review (${observationId})`,
      summary: cleanNote,
      proposedSourceUrl: null,
      submittedAt: new Date().toISOString(),
      decision: REVIEW_DECISIONS.PENDING,
      targetObservationId: observationId,
    };
    nextReviewQueue = [reviewItem, ...nextReviewQueue];
    nextAudit = [
      {
        auditId: `aud-${Date.now()}-${nextAudit.length + 1}`,
        timestamp: new Date().toISOString(),
        actorRole: 'system_guard',
        actionType: 'quarantined_sensitive_observation',
        projectId,
        summary: `Observation ${observationId} routed to human review (${guard.code || 'user_flagged'}).`,
        entryHash: sha256Hex(`${observationId}|${projectId}|quarantine`),
      },
      ...nextAudit,
    ];
  } else {
    nextAudit = [
      {
        auditId: `aud-${Date.now()}-${nextAudit.length + 1}`,
        timestamp: new Date().toISOString(),
        actorRole: 'citizen_observer',
        actionType: 'citizen_observation_logged',
        projectId,
        summary: `Logged non-PII citizen observation ${observationId} (${condition}).`,
        entryHash: sha256Hex(`${observationId}|${projectId}|${condition}`),
      },
      ...nextAudit,
    ];
  }

  return {
    observation,
    quarantined: needsHumanReview,
    nextState: {
      ...state,
      observations: [observation, ...(state.observations || [])],
      reviewQueue: nextReviewQueue,
      auditHistory: nextAudit,
    },
  };
}

/**
 * Submits a correction or conflict flag into the human review queue.
 */
export function submitHumanReviewRequest(
  state,
  {
    projectId,
    reviewType,
    title,
    summary,
    proposedSourceUrl = '',
  }
) {
  const exists = (state.records || []).some((r) => r.projectId === projectId);
  if (!exists) {
    throw new Error('Selected public work record does not exist.');
  }
  if (!Object.values(REVIEW_TYPES).includes(reviewType)) {
    throw new Error('Invalid human review category.');
  }
  const cleanTitle = sanitizePlainText(title, { max: 140, multiline: false });
  const cleanSummary = sanitizePlainText(summary, { max: 400, multiline: false });
  if (cleanTitle.length < 5 || cleanSummary.length < 10) {
    throw new Error('Provide a clear review title (5+ chars) and factual summary (10+ chars).');
  }

  const guard = detectSensitiveOrCredentialInput(`${cleanTitle} ${cleanSummary}`);
  if (guard.blocked) {
    throw new Error(guard.reason);
  }

  let validUrl = null;
  if (proposedSourceUrl && proposedSourceUrl.trim()) {
    validUrl = safeHttpUrl(proposedSourceUrl);
    if (!validUrl) {
      throw new Error('Proposed official source URL must be a valid http(s) URL.');
    }
  } else if (reviewType === REVIEW_TYPES.CORRECTION) {
    throw new Error('Correction requests require a dated official http(s) source URL.');
  }

  const reviewItem = {
    reviewId: `rev-${Date.now()}-${(state.reviewQueue || []).length + 1}`,
    projectId,
    reviewType,
    title: cleanTitle,
    summary: cleanSummary,
    proposedSourceUrl: validUrl,
    submittedAt: new Date().toISOString(),
    decision: REVIEW_DECISIONS.PENDING,
  };

  const auditEntry = {
    auditId: `aud-${Date.now()}-${(state.auditHistory || []).length + 1}`,
    timestamp: new Date().toISOString(),
    actorRole: 'citizen_contributor',
    actionType: 'human_review_requested',
    projectId,
    summary: `Queued ${reviewType} review "${cleanTitle}".`,
    entryHash: sha256Hex(`${reviewItem.reviewId}|${projectId}|${reviewType}`),
  };

  return {
    reviewItem,
    nextState: {
      ...state,
      reviewQueue: [reviewItem, ...(state.reviewQueue || [])],
      auditHistory: [auditEntry, ...(state.auditHistory || [])],
    },
  };
}

/**
 * Resolves a human review item (correction, conflict, extracted_clause, sensitive_submission)
 * with fail-closed role enforcement and immutable audit logging.
 */
export function resolveHumanReviewItem(
  state,
  {
    reviewId,
    decision,
    reviewerRole,
    rationale,
    redactedNote = '',
  }
) {
  if (!ALLOWED_HUMAN_REVIEWERS.includes(reviewerRole)) {
    throw new Error('Human review decision denied: authorized reviewer role required.');
  }
  if (!Object.values(REVIEW_DECISIONS).includes(decision) || decision === REVIEW_DECISIONS.PENDING) {
    throw new Error('Select a valid final review decision.');
  }
  const cleanRationale = sanitizePlainText(rationale, { max: 300, multiline: false });
  if (cleanRationale.length < 8) {
    throw new Error('Reviewer rationale (at least 8 characters) is required for audit history.');
  }
  const guard = detectSensitiveOrCredentialInput(cleanRationale);
  if (guard.blocked) {
    throw new Error(guard.reason);
  }

  const queue = state.reviewQueue || [];
  const idx = queue.findIndex((item) => item.reviewId === reviewId);
  if (idx === -1) {
    throw new Error(`Review item "${reviewId}" not found.`);
  }
  const item = queue[idx];

  const updatedItem = {
    ...item,
    decision,
    reviewedByRole: reviewerRole,
    reviewedAt: new Date().toISOString(),
    rationale: cleanRationale,
  };
  const nextQueue = [...queue];
  nextQueue[idx] = updatedItem;

  let nextRecords = state.records;
  let nextObservations = state.observations;

  // Apply decision outcomes cleanly without deleting historical data
  if (item.reviewType === REVIEW_TYPES.EXTRACTED_CLAUSE && item.targetClauseId) {
    nextRecords = state.records.map((rec) => {
      if (rec.projectId !== item.projectId) return rec;
      return {
        ...rec,
        extractedClauses: (rec.extractedClauses || []).map((cl) =>
          cl.clauseId === item.targetClauseId
            ? {
                ...cl,
                verificationStatus:
                  decision === REVIEW_DECISIONS.APPROVED ? 'verified_clause' : 'rejected_clause',
                reviewedByRole: reviewerRole,
              }
            : cl
        ),
      };
    });
  }

  if (item.reviewType === REVIEW_TYPES.CONFLICT) {
    nextRecords = state.records.map((rec) => {
      if (rec.projectId !== item.projectId) return rec;
      return {
        ...rec,
        sourceConflicts: (rec.sourceConflicts || []).map((cf) => ({
          ...cf,
          resolved: decision === REVIEW_DECISIONS.APPROVED,
          resolutionNote: cleanRationale,
        })),
      };
    });
  }

  if (item.reviewType === REVIEW_TYPES.SENSITIVE_SUBMISSION && item.targetObservationId) {
    const safeRedacted = sanitizePlainText(redactedNote, { max: 400, multiline: false });
    if (decision === REVIEW_DECISIONS.REDACTED_AND_APPROVED) {
      const redGuard = detectSensitiveOrCredentialInput(safeRedacted);
      if (!safeRedacted || safeRedacted.length < 10 || redGuard.blocked || redGuard.requiresHumanReview) {
        throw new Error('Redacted observation must be at least 10 characters and free of PII/sensitive claims.');
      }
    }
    nextObservations = (state.observations || []).map((obs) => {
      if (obs.observationId !== item.targetObservationId) return obs;
      if (decision === REVIEW_DECISIONS.REJECTED) {
        return {
          ...obs,
          corridorNote: '[Withheld after human review — sensitive content]',
          reviewStatus: 'rejected',
          uncertaintyLabel: 'Withheld by Human Reviewer',
        };
      }
      return {
        ...obs,
        corridorNote:
          decision === REVIEW_DECISIONS.REDACTED_AND_APPROVED ? safeRedacted : obs.corridorNote,
        reviewStatus: 'approved',
        uncertaintyLabel: 'Citizen-Submitted — Redacted & Reviewed (Not Official Certification)',
      };
    });
  }

  const auditEntry = {
    auditId: `aud-${Date.now()}-${(state.auditHistory || []).length + 1}`,
    timestamp: new Date().toISOString(),
    actorRole: reviewerRole,
    actionType: `review_${decision}`,
    projectId: item.projectId,
    summary: `[${item.reviewType}] ${item.title} -> ${decision} (${cleanRationale})`,
    entryHash: sha256Hex(`${reviewId}|${decision}|${reviewerRole}|${cleanRationale}`),
  };

  return {
    updatedItem,
    nextState: {
      ...state,
      records: nextRecords,
      observations: nextObservations,
      reviewQueue: nextQueue,
      auditHistory: [auditEntry, ...(state.auditHistory || [])],
    },
  };
}

/**
 * Returns glossary terms relevant to a specific journey step (or all terms).
 */
export function getContextualGlossary(stepId = 'all') {
  if (!stepId || stepId === 'all') return PUBLIC_WORKS_GLOSSARY;
  const matched = PUBLIC_WORKS_GLOSSARY.filter((term) => term.stepKeys.includes(stepId));
  return matched.length > 0 ? matched : PUBLIC_WORKS_GLOSSARY;
}

/**
 * Builds a neutral, printable case summary (never includes private evidence notes or PII).
 */
export function buildPrintableCaseSummary({
  record,
  health,
  observations = [],
  reviewItems = [],
  auditHistory = [],
  checklistProgress = {},
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  if (!record) {
    throw new Error('Cannot generate case summary without a selected public work record.');
  }

  const projectObservations = observations.filter(
    (obs) => obs.projectId === record.projectId && obs.reviewStatus !== 'rejected'
  );
  const projectReviews = reviewItems.filter((rev) => rev.projectId === record.projectId);
  const projectAudits = auditHistory.filter((aud) => aud.projectId === record.projectId);
  const completedChecklistCount = Object.values(checklistProgress || {}).filter(Boolean).length;

  const lines = [
    '====================================================================',
    'CIVIC HELP SETU — NEUTRAL PUBLIC WORKS MILESTONE CASE SUMMARY',
    `Generated Reference Date: ${referenceDate}`,
    'Notice: Informational transparency summary only. Not a legal ruling or audit certificate.',
    '====================================================================',
    '',
    '1. OFFICIAL RECORD & PROVENANCE',
    `Project ID: ${record.projectId}`,
    `Title: ${record.title}`,
    `Jurisdiction: ${record.geography?.state} (${record.geography?.jurisdictionCode}) · ${record.geography?.wardLabel}`,
    `Authority: ${record.authority?.name}`,
    `Tender Ref: ${record.tenderRef || 'Not published'} | Work Order Ref: ${record.workOrderRef || 'Not published'}`,
    `Tender Status: ${record.status?.tenderStatus || 'unknown'} | Work Order Status: ${record.status?.workOrderStatus || 'incomplete_record'}`,
    `Publication Date: ${record.effectiveDates?.publicationDate || 'Not stated'} | Last Verified: ${record.effectiveDates?.verificationDate || 'Not stated'}`,
    `Expected Completion Date: ${record.effectiveDates?.expectedCompletionDate || 'Not published in official source'}`,
    '',
    'Dated Official Sources:',
    ...(record.officialSources || []).map(
      (src) =>
        `- [${src.publicationDate || 'undated'}] ${src.title} | URL: ${safeHttpUrl(src.url) || 'Unavailable'} | Verified: ${src.verificationDate || 'Unverified'}`
    ),
    '',
    '2. SUPERSESSION / AMENDMENT HISTORY',
    ...(record.supersessionHistory?.length
      ? record.supersessionHistory.map(
          (s) => `- v${s.version} (${s.publishedAt}, ${s.status}): ${s.summary}`
        )
      : ['- No superseding corrigenda recorded.']),
    '',
    '3. MISSING, STALE, DUPLICATE & CONFLICT WARNINGS',
    ...(health?.nonInferenceNotices?.length
      ? health.nonInferenceNotices.map((n) => `- WARNING: ${n}`)
      : ['- No missing-data, staleness, or conflict warnings triggered.']),
    '',
    '4. OFFICIAL MILESTONES',
    ...(record.milestones || []).map(
      (m) =>
        `- Step ${m.sequence}: ${m.title} | Status: ${m.status} | Target: ${m.targetDate || 'Not published'} | Verified: ${m.verificationDate || 'Unverified'}`
    ),
    '',
    '5. CITIZEN OBSERVATIONS (USER-SUBMITTED — NOT OFFICIAL VERIFICATION)',
    ...(projectObservations.length
      ? projectObservations.map(
          (o) => `- [${o.observedDate}] (${o.uncertaintyLabel}) ${o.condition}: ${o.corridorNote}`
        )
      : ['- No citizen observations recorded for this work.']),
    '',
    '6. CITIZEN CHECKLIST PROGRESS & HUMAN REVIEW AUDIT',
    `- Checklist items completed on this device: ${completedChecklistCount}`,
    '- Private evidence notes are intentionally excluded from printable/shared summaries.',
    ...(projectReviews.length
      ? projectReviews.map((r) => `- Review [${r.reviewType}] (${r.decision}): ${r.title}`)
      : ['- No open or resolved human review items for this work.']),
    ...(projectAudits.length
      ? projectAudits.slice(0, 5).map((a) => `- Audit [${a.timestamp}] (${a.actorRole}): ${a.summary}`)
      : ['- No audit log entries recorded yet.']),
  ];

  return {
    generatedAt: referenceDate,
    projectId: record.projectId,
    officialSectionCount: (record.officialSources || []).length,
    warningCount: (health?.nonInferenceNotices || []).length,
    citizenObservationCount: projectObservations.length,
    textSummary: lines.join('\n'),
  };
}

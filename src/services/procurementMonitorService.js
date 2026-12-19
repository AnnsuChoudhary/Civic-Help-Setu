/**
 * Deterministic civic workflow engine for Government Procurement Tender Accessibility
 * and Small-Supplier Participation Monitor (#3826).
 *
 * Guarantees:
 * - Zero invented legal conclusions, entitlements, fees, deadlines, or tender status.
 * - Every displayed clause or rule retains dated official source provenance.
 * - Official records are strictly separated from unverified user observations.
 * - Sensitive credentials/PII are blocked from public records and quarantined (redacted) for human review.
 */

import {
  DEFAULT_STALE_THRESHOLD_DAYS,
  HUMAN_REVIEW_CATEGORIES,
  HUMAN_REVIEW_STATUSES,
  RECORD_PROVENANCE_TIERS,
  detectDuplicateRecords,
  detectNoticeConflicts,
  detectSensitivePersonalData,
  evaluateNoticeFreshness,
  isSafeOfficialHttpsUrl,
  isValidIsoDate,
} from '../data/procurementMonitorModels.js';
import {
  INITIAL_HUMAN_REVIEW_QUEUE,
  MONITOR_NOTICES_FIXTURES,
  MONITOR_UI_CATALOG,
  PROCUREMENT_GLOSSARY,
} from '../data/procurementMonitorFixtures.js';

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'admin',
  'maintainer',
  'procurement_reviewer',
]);

const REDACT_RULES = [
  { regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, replacement: '[REDACTED-IFSC]' },
  { regex: /\b[a-z0-9._-]{3,}@(?:upi|ybl|okaxis|okicici|oksbi|paytm|ibl)\b/gi, replacement: '[REDACTED-UPI]' },
  { regex: /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, replacement: '[REDACTED-TOKEN]' },
  { regex: /\b(?:password|passcode|otp|pin|dsc_key|private_key|secret_token)\s*[:=]\s*\S+/gi, replacement: '[REDACTED-SECRET]' },
  { regex: /data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]{32,}/gi, replacement: '[REDACTED-BINARY]' },
  { regex: /\b(?:bid\s*amount|financial\s*bid|quote\s*price|l1\s*quote)\s*[:=]\s*\S+/gi, replacement: '[REDACTED-BID]' },
];

export function redactSensitiveText(text) {
  if (typeof text !== 'string') return '';
  let output = text.replace(/<[^>]*>/g, '').trim();
  for (const rule of REDACT_RULES) {
    rule.regex.lastIndex = 0;
    output = output.replace(rule.regex, rule.replacement);
  }
  return output;
}

export function getMonitorUiStrings(language = 'en') {
  const base = MONITOR_UI_CATALOG.en;
  const localized = MONITOR_UI_CATALOG[language] || {};
  return { ...base, ...localized };
}

export function findContextualGlossaryTerms(noticeOrClauses, glossary = PROCUREMENT_GLOSSARY) {
  if (!noticeOrClauses) return glossary;
  const clauses = Array.isArray(noticeOrClauses)
    ? noticeOrClauses
    : noticeOrClauses.extractedClauses || [];
  const activeTypes = new Set(clauses.map((c) => c.clauseType));
  return glossary.filter(
    (entry) =>
      entry.relatedClauseTypes.some((type) => activeTypes.has(type)) ||
      entry.id === 'corrigendum'
  );
}

/**
 * Lists procurement notices with jurisdiction filtering, freshness, duplicate flags, and conflict counts.
 */
export function listProcurementNotices({
  notices = MONITOR_NOTICES_FIXTURES,
  jurisdictionLevel = 'all',
  state = '',
  category = 'all',
  status = 'all',
  searchQuery = '',
  includeDuplicates = true,
  referenceDate = '2026-12-19',
} = {}) {
  if (!Array.isArray(notices)) {
    throw new Error('Official notice dataset is unavailable.');
  }

  const duplicates = detectDuplicateRecords(notices);
  const duplicateNoticeIds = new Set(duplicates.flatMap((d) => d.noticeIds));

  const levelClean = String(jurisdictionLevel || 'all').trim().toLowerCase();
  const stateClean = String(state || '').trim().toLowerCase();
  const categoryClean = String(category || 'all').trim().toLowerCase();
  const statusClean = String(status || 'all').trim().toLowerCase();
  const queryClean = String(searchQuery || '').trim().toLowerCase();

  return notices
    .map((notice) => {
      const freshness = evaluateNoticeFreshness(notice.effectiveDates, referenceDate);
      const conflicts = detectNoticeConflicts(notice);
      const duplicateEntries = duplicates.filter((d) => d.noticeIds.includes(notice.id));
      const isDuplicate = duplicateNoticeIds.has(notice.id);
      return {
        ...notice,
        provenanceTier: RECORD_PROVENANCE_TIERS.OFFICIAL_VERIFIED,
        freshness,
        conflicts,
        isDuplicate,
        duplicateEntries,
      };
    })
    .filter((item) => {
      if (!includeDuplicates && item.status === 'superseded' && item.isDuplicate) return false;
      if (levelClean !== 'all' && String(item.geography?.level || '').toLowerCase() !== levelClean) {
        return false;
      }
      if (stateClean) {
        const states = (item.geography?.states || []).map((s) => s.toLowerCase());
        if (item.geography?.level !== 'national' && !states.includes(stateClean)) {
          return false;
        }
      }
      if (categoryClean !== 'all' && String(item.category || '').toLowerCase() !== categoryClean) {
        return false;
      }
      if (statusClean !== 'all' && String(item.status || '').toLowerCase() !== statusClean) {
        return false;
      }
      if (queryClean) {
        const haystack = [
          item.id,
          item.tenderRefNumber,
          item.title,
          item.plainTitle,
          item.authority?.name,
          item.authority?.portalName,
          ...(item.geography?.states || []),
          item.geography?.localBody,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(queryClean)) return false;
      }
      return true;
    });
}

/**
 * Looks up a single tender notice by id or tenderRefNumber with explicit failure modes.
 * Never fabricates fallback rules when lookup fails.
 */
export function lookupProcurementNotice({
  id = '',
  tenderRefNumber = '',
  notices = MONITOR_NOTICES_FIXTURES,
  referenceDate = '2026-12-19',
  simulateLookupError = false,
} = {}) {
  if (simulateLookupError) {
    return {
      ok: false,
      errorCode: 'LOOKUP_FAILED',
      message: 'Official procurement portal lookup failed. No deadlines, fees, or exemptions have been inferred.',
      recoverable: true,
      notice: null,
    };
  }

  const cleanId = String(id || '').trim();
  const cleanRef = String(tenderRefNumber || '').trim().toUpperCase();
  if (!cleanId && !cleanRef) {
    return {
      ok: false,
      errorCode: 'INVALID_QUERY',
      message: 'Provide a tender ID or official tender reference number to look up.',
      recoverable: true,
      notice: null,
    };
  }

  const enriched = listProcurementNotices({ notices, referenceDate });
  const matches = enriched.filter(
    (n) =>
      (cleanId && n.id === cleanId) ||
      (cleanRef && String(n.tenderRefNumber || '').toUpperCase() === cleanRef)
  );

  if (matches.length === 0) {
    return {
      ok: false,
      errorCode: 'NOT_FOUND',
      message: `No verified official record matched "${cleanId || cleanRef}". Verify the reference directly on the official procurement portal.`,
      recoverable: true,
      notice: null,
    };
  }

  return {
    ok: true,
    errorCode: null,
    notice: matches[0],
    matchingRecordsCount: matches.length,
    duplicateMatches: matches.length > 1 ? matches : [],
    freshness: matches[0].freshness,
    conflicts: matches[0].conflicts,
  };
}

/**
 * Deterministic official clause extraction for EMD, turnover, experience, and accessibility terms.
 * Never infers unstated fees, exemptions, deadlines, or legal eligibility.
 */
export function extractTenderClausesFromText({
  rawText = '',
  sourceUrl = '',
  publicationDate = '',
  verificationDate = '',
} = {}) {
  const errors = [];
  if (typeof rawText !== 'string' || rawText.trim().length < 15) {
    errors.push('Official notice excerpt must be at least 15 characters.');
  }
  if (!isSafeOfficialHttpsUrl(sourceUrl)) {
    errors.push('Valid https:// official source URL is required for clause extraction.');
  }
  if (!isValidIsoDate(publicationDate)) {
    errors.push('Valid YYYY-MM-DD publication date is required.');
  }
  if (!isValidIsoDate(verificationDate)) {
    errors.push('Valid YYYY-MM-DD verification date is required.');
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      clauses: [],
      reviewFlags: [],
    };
  }

  const sensitivity = detectSensitivePersonalData(rawText);
  if (sensitivity.hasSensitiveData) {
    return {
      ok: false,
      errors: [
        `Refused extraction: input contains prohibited sensitive data (${sensitivity.findings.map((f) => f.label).join(', ')}).`,
      ],
      clauses: [],
      reviewFlags: [],
      quarantinedSensitive: true,
    };
  }

  const cleanText = rawText.trim();
  const sentences = cleanText
    .split(/(?<=[.;\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const citation = {
    sourceUrl: sourceUrl.trim(),
    publicationDate,
    verificationDate,
  };

  const specs = [
    {
      clauseType: 'emd',
      clauseId: 'ext-emd',
      sectionRef: 'Extracted EMD / Bid Security Clause',
      pattern: /\b(emd|earnest money|bid security|udyam|gfr\s*170|surety bond)\b/i,
      missingNote: 'EMD amount or exemption rule is not stated in the excerpt; do not assume waiver.',
    },
    {
      clauseType: 'turnover',
      clauseId: 'ext-turnover',
      sectionRef: 'Extracted Annual Turnover Clause',
      pattern: /\b(turnover|financial\s+year|annual\s+revenue|net\s+worth)\b/i,
      missingNote: 'Turnover threshold is not stated in the excerpt; do not assume zero turnover.',
    },
    {
      clauseType: 'experience',
      clauseId: 'ext-experience',
      sectionRef: 'Extracted Prior Experience Clause',
      pattern: /\b(experience|past\s+performance|similar\s+work|completed\s+project|supplied)\b/i,
      missingNote: 'Prior experience requirement is not stated in the excerpt; check full NIT.',
    },
    {
      clauseType: 'accessibility',
      clauseId: 'ext-accessibility',
      sectionRef: 'Extracted Accessibility & Submission Support Clause',
      pattern: /\b(accessibility|accessible|wcag|screen[\s-]?reader|braille|ramp|tactile|assistive|helpdesk|multilingual|gigw)\b/i,
      missingNote: 'Portal or physical accessibility accommodation is not stated in the excerpt.',
    },
  ];

  const clauses = [];
  const reviewFlags = [];

  for (const spec of specs) {
    const matched = sentences.filter((line) => spec.pattern.test(line));
    if (matched.length === 0) {
      clauses.push({
        clauseId: spec.clauseId,
        sectionRef: spec.sectionRef,
        clauseType: spec.clauseType,
        verbatimText: '',
        plainSummary: spec.missingNote,
        terms: null,
        extractionStatus: 'missing_in_notice',
        uncertaintyNote: spec.missingNote,
        sourceCitation: null,
      });
      continue;
    }

    const joined = matched.join(' ');
    const hasAmbiguity = /\b(tbd|to be announced|subject to|may vary|corrigendum awaited|clarification pending)\b/i.test(joined);
    const amountMatch = joined.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/i);
    const parsedAmount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : null;
    const msmeMentioned = /\b(mse|msme|udyam|startup|sc\/st)\b/i.test(joined);
    const exemptionMentioned = /\b(exempt|waived|waiver|relaxation|relaxed)\b/i.test(joined);

    const status = hasAmbiguity ? 'needs_human_review' : 'verified_from_source';
    const clause = {
      clauseId: spec.clauseId,
      sectionRef: spec.sectionRef,
      clauseType: spec.clauseType,
      verbatimText: joined,
      plainSummary: hasAmbiguity
        ? `Stated in notice with ambiguous qualifier — human review recommended: "${joined}"`
        : joined,
      terms: {
        extractedAmountInr: Number.isFinite(parsedAmount) ? parsedAmount : null,
        msmeOrStartupMentioned: msmeMentioned,
        exemptionWordPresent: exemptionMentioned,
      },
      extractionStatus: status,
      uncertaintyNote: hasAmbiguity
        ? 'Contains conditional or pending language ("subject to" / "TBD"); requires human verification against official portal.'
        : '',
      sourceCitation: citation,
    };

    clauses.push(clause);
    if (hasAmbiguity) {
      reviewFlags.push({
        clauseId: spec.clauseId,
        clauseType: spec.clauseType,
        reason: clause.uncertaintyNote,
      });
    }
  }

  return {
    ok: true,
    errors: [],
    clauses,
    reviewFlags,
  };
}

/**
 * Builds factual amendment diff timeline & supersession history for a notice.
 */
export function buildAmendmentDiffTimeline(notice) {
  if (!notice) {
    return {
      versions: [],
      supersessionHistory: [],
      hasAmendments: false,
      hasConflictingAmendments: false,
    };
  }

  const versions = [...(notice.amendmentHistory || [])].sort(
    (a, b) => (a.versionNumber || 0) - (b.versionNumber || 0)
  );
  const supersessionHistory = [...(notice.source?.supersessionHistory || [])];
  const hasConflictingAmendments = versions.some((v) =>
    (v.changes || []).some((c) => c.isConflicting === true)
  );

  return {
    versions,
    supersessionHistory,
    hasAmendments: versions.length > 1 || supersessionHistory.length > 1,
    hasConflictingAmendments,
  };
}

/**
 * Separates official records from user observations and guards against credentials/PII.
 */
export function submitUserObservation(
  {
    noticeId = '',
    tenderRefNumber = '',
    observationType = 'accessibility_note',
    observationText = '',
    sourceUrl = '',
    flagForHumanReview = true,
    submittedByRole = 'small_supplier',
    timestamp = new Date().toISOString(),
  } = {},
  {
    observations = [],
    reviewQueue = [...INITIAL_HUMAN_REVIEW_QUEUE],
    auditHistory = [],
  } = {}
) {
  const cleanText = typeof observationText === 'string' ? observationText.trim() : '';
  if (!noticeId || cleanText.length < 8) {
    return {
      ok: false,
      error: 'Notice selection and an observation of at least 8 characters are required.',
      observations,
      reviewQueue,
      auditHistory,
    };
  }

  const sensitivity = detectSensitivePersonalData(cleanText);
  if (sensitivity.hasSensitiveData) {
    const redactedSummary = redactSensitiveText(cleanText);
    const reviewItem = {
      id: `hr-sens-${Date.now()}`,
      noticeId,
      tenderRefNumber: tenderRefNumber || noticeId,
      reviewType: 'sensitive_submission',
      status: 'pending_review',
      summary: `Blocked sensitive submission (${sensitivity.findings.map((f) => f.label).join(', ')}): ${redactedSummary}`,
      officialSourceUrl: '',
      submittedAt: timestamp,
      submittedByRole,
      containsSensitiveRedaction: true,
      auditTrail: [
        {
          action: 'quarantined_redacted',
          actorRole: 'pii_guard',
          timestamp,
          note: 'Raw credentials/personal data blocked from public display and stored redacted for human review.',
        },
      ],
    };

    const auditEntry = {
      id: `aud-${Date.now()}`,
      timestamp,
      action: 'sensitive_submission_quarantined',
      noticeId,
      actorRole: 'pii_guard',
      detail: `Blocked and redacted ${sensitivity.findings.length} sensitive pattern(s).`,
    };

    return {
      ok: false,
      quarantined: true,
      error:
        'Submission blocked from public display because it appears to contain personal identifiers, credentials, or bid pricing. A redacted flag was queued for human safety review.',
      reviewItem,
      observations,
      reviewQueue: [reviewItem, ...reviewQueue],
      auditHistory: [auditEntry, ...auditHistory],
    };
  }

  const cleanSourceUrl = isSafeOfficialHttpsUrl(sourceUrl) ? sourceUrl.trim() : '';
  const observation = {
    id: `obs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    noticeId,
    tenderRefNumber: tenderRefNumber || noticeId,
    provenanceTier: RECORD_PROVENANCE_TIERS.USER_OBSERVATION,
    verified: false,
    uncertaintyLabel: 'Unverified User Observation — does not alter official notice rules',
    observationType,
    observationText: redactSensitiveText(cleanText),
    sourceUrl: cleanSourceUrl,
    submittedByRole,
    submittedAt: timestamp,
  };

  let nextQueue = reviewQueue;
  let nextAudit = auditHistory;

  if (flagForHumanReview) {
    const mappedType =
      observationType === 'conflict_report'
        ? 'conflict'
        : observationType === 'clause_ambiguity'
          ? 'extracted_clause'
          : 'correction';

    const reviewItem = {
      id: `hr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      noticeId,
      tenderRefNumber: tenderRefNumber || noticeId,
      reviewType: mappedType,
      status: cleanSourceUrl ? 'pending_review' : 'needs_official_source',
      summary: observation.observationText,
      officialSourceUrl: cleanSourceUrl,
      submittedAt: timestamp,
      submittedByRole,
      containsSensitiveRedaction: false,
      auditTrail: [
        {
          action: 'created',
          actorRole: submittedByRole,
          timestamp,
          note: `Queued as ${mappedType} from user observation.`,
        },
      ],
    };
    nextQueue = [reviewItem, ...reviewQueue];
    nextAudit = [
      {
        id: `aud-${Date.now()}`,
        timestamp,
        action: 'observation_flagged_for_review',
        noticeId,
        actorRole: submittedByRole,
        detail: `Queued ${mappedType} review (${reviewItem.id}).`,
      },
      ...auditHistory,
    ];
  }

  return {
    ok: true,
    quarantined: false,
    observation,
    observations: [observation, ...observations],
    reviewQueue: nextQueue,
    auditHistory: nextAudit,
  };
}

/**
 * Creates a human review flag directly from an extracted clause, duplicate, or conflict.
 */
export function createHumanReviewFlag(
  {
    noticeId,
    tenderRefNumber = '',
    reviewType = 'extracted_clause',
    summary = '',
    officialSourceUrl = '',
    submittedByRole = 'small_supplier',
    timestamp = new Date().toISOString(),
  },
  reviewQueue = [...INITIAL_HUMAN_REVIEW_QUEUE],
  auditHistory = []
) {
  if (!HUMAN_REVIEW_CATEGORIES.includes(reviewType)) {
    return {
      ok: false,
      error: `Invalid reviewType "${reviewType}".`,
      reviewQueue,
      auditHistory,
    };
  }
  const cleanSummary = redactSensitiveText(summary);
  if (!noticeId || cleanSummary.length < 5) {
    return {
      ok: false,
      error: 'noticeId and summary are required.',
      reviewQueue,
      auditHistory,
    };
  }

  const sensitivity = detectSensitivePersonalData(summary);
  const effectiveType = sensitivity.hasSensitiveData ? 'sensitive_submission' : reviewType;
  const item = {
    id: `hr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    noticeId,
    tenderRefNumber: tenderRefNumber || noticeId,
    reviewType: effectiveType,
    status: 'pending_review',
    summary: cleanSummary,
    officialSourceUrl: isSafeOfficialHttpsUrl(officialSourceUrl) ? officialSourceUrl.trim() : '',
    submittedAt: timestamp,
    submittedByRole,
    containsSensitiveRedaction: sensitivity.hasSensitiveData,
    auditTrail: [
      {
        action: 'flagged',
        actorRole: submittedByRole,
        timestamp,
        note: `Created ${effectiveType} flag.`,
      },
    ],
  };

  const auditEntry = {
    id: `aud-${Date.now()}`,
    timestamp,
    action: 'review_flag_created',
    noticeId,
    actorRole: submittedByRole,
    detail: `Flagged ${effectiveType} (${item.id}).`,
  };

  return {
    ok: true,
    item,
    reviewQueue: [item, ...reviewQueue],
    auditHistory: [auditEntry, ...auditHistory],
  };
}

/**
 * Role-gated human review decision with fail-closed source verification and audit log.
 */
export function resolveHumanReviewItem(
  {
    itemId,
    decision,
    reviewerNote = '',
    officialSourceUrl = '',
    actor = null,
    timestamp = new Date().toISOString(),
  },
  reviewQueue = [],
  auditHistory = []
) {
  const role = String(actor?.role || '').toLowerCase();
  if (!ALLOWED_REVIEWER_ROLES.includes(role)) {
    return {
      ok: false,
      status: 403,
      error: `Role "${actor?.role || 'anonymous'}" is not authorized to adjudicate human review flags.`,
      reviewQueue,
      auditHistory,
    };
  }

  if (!HUMAN_REVIEW_STATUSES.includes(decision)) {
    return {
      ok: false,
      status: 400,
      error: `Unsupported review decision "${decision}".`,
      reviewQueue,
      auditHistory,
    };
  }

  const target = reviewQueue.find((i) => i.id === itemId);
  if (!target) {
    return {
      ok: false,
      status: 404,
      error: `Review item "${itemId}" not found.`,
      reviewQueue,
      auditHistory,
    };
  }

  const candidateUrl = isSafeOfficialHttpsUrl(officialSourceUrl)
    ? officialSourceUrl.trim()
    : target.officialSourceUrl;

  if (decision === 'approved') {
    if (target.reviewType === 'sensitive_submission') {
      return {
        ok: false,
        status: 400,
        error: 'Sensitive submissions cannot be approved into official records; reject or scrub first.',
        reviewQueue,
        auditHistory,
      };
    }
    if (!isSafeOfficialHttpsUrl(candidateUrl)) {
      return {
        ok: false,
        status: 400,
        error: 'Approving a correction or clause requires a verified https:// official portal URL.',
        reviewQueue,
        auditHistory,
      };
    }
  }

  const cleanNote = redactSensitiveText(reviewerNote) || `Decision set to ${decision}.`;
  const nextQueue = reviewQueue.map((item) => {
    if (item.id !== itemId) return item;
    return {
      ...item,
      status: decision,
      officialSourceUrl: candidateUrl || '',
      reviewedAt: timestamp,
      reviewedByRole: role,
      reviewerNote: cleanNote,
      auditTrail: [
        ...(item.auditTrail || []),
        {
          action: decision,
          actorRole: role,
          timestamp,
          note: cleanNote,
        },
      ],
    };
  });

  const auditEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp,
    action: `review_${decision}`,
    noticeId: target.noticeId,
    itemId,
    actorRole: role,
    detail: cleanNote,
  };

  return {
    ok: true,
    status: 200,
    reviewQueue: nextQueue,
    auditHistory: [auditEntry, ...auditHistory],
  };
}

/**
 * Builds checklist items from notice clauses without inventing missing requirements.
 */
export function buildSupplierChecklist(notice, savedItems = {}) {
  if (!notice) return [];
  const prompts = notice.officialChecklistPrompts || [];
  return prompts.map((prompt) => {
    const relatedClause = (notice.extractedClauses || []).find(
      (c) => c.clauseId === prompt.clauseId
    );
    const saved = savedItems[prompt.id] || {};
    return {
      id: prompt.id,
      label: prompt.label,
      clauseId: prompt.clauseId,
      clauseStatus: relatedClause?.extractionStatus || 'needs_human_review',
      sourceUrl: relatedClause?.sourceCitation?.sourceUrl || notice.source?.sourceUrl || '',
      status: saved.status || 'pending',
      referenceNote: saved.referenceNote || '',
    };
  });
}

/**
 * Builds a structured printable case summary with explicit uncertainty & non-advisory notice.
 */
export function buildPrintableCaseSummary({
  notice,
  checklist = [],
  privateNotes = '',
  observations = [],
  referenceDate = '2026-12-19',
} = {}) {
  if (!notice) {
    return null;
  }

  const freshness = evaluateNoticeFreshness(notice.effectiveDates, referenceDate);
  const conflicts = detectNoticeConflicts(notice);
  const noticeObservations = observations.filter((o) => o.noticeId === notice.id);
  const safePrivateNotes = redactSensitiveText(privateNotes);

  const lines = [
    'CIVIC HELP SETU — SMALL-SUPPLIER TENDER PARTICIPATION CASE SUMMARY',
    'DISCLAIMER: Informational readiness summary only. Not legal advice or an eligibility determination.',
    `Tender Reference: ${notice.tenderRefNumber}`,
    `Title: ${notice.title}`,
    `Authority: ${notice.authority?.name || 'Unknown'} (${notice.authority?.portalName || 'Portal unverified'})`,
    `Jurisdiction: ${notice.geography?.level || 'unknown'} ${notice.geography?.states?.join(', ') || ''}`.trim(),
    `Status: ${notice.status}`,
    `Publication Date: ${notice.effectiveDates?.publicationDate || 'Not stated'}`,
    `Closing Date: ${notice.effectiveDates?.closingDate || 'Missing / Check official portal'}`,
    `Verification Date: ${notice.effectiveDates?.verificationDate || 'Unverified'} (${freshness.label})`,
    `Official Source URL: ${notice.source?.sourceUrl || 'Missing'}`,
    '',
    'EXTRACTED CLAUSES & ACCESSIBILITY TERMS:',
    ...(notice.extractedClauses || []).map(
      (c) =>
        `- [${c.clauseType.toUpperCase()} | ${c.extractionStatus}] ${c.sectionRef}: ${c.plainSummary} (Source: ${c.sourceCitation?.sourceUrl || 'Missing — do not infer'})`
    ),
    '',
    'CONFLICTS / MISSING / UNCERTAINTY FLAGS:',
    ...(conflicts.length > 0
      ? conflicts.map((c) => `- [${c.severity.toUpperCase()}] ${c.message}`)
      : ['- None flagged in current verification snapshot.']),
    '',
    'SUPPLIER READINESS CHECKLIST:',
    ...(checklist.length > 0
      ? checklist.map((item) => `- [${item.status.toUpperCase()}] ${item.label}${item.referenceNote ? ` (Ref: ${item.referenceNote})` : ''}`)
      : ['- No checklist items derived (verify incomplete notice on portal).']),
    '',
    'PRIVATE LOCAL EVIDENCE NOTES (BROWSER-ONLY, REDACTED):',
    safePrivateNotes || '(None saved)',
    '',
    'UNVERIFIED USER OBSERVATIONS (SEPARATE FROM OFFICIAL RECORD):',
    ...(noticeObservations.length > 0
      ? noticeObservations.map((o) => `- [UNVERIFIED] ${o.observationText}`)
      : ['- None submitted']),
  ];

  return {
    generatedAt: referenceDate,
    tenderRefNumber: notice.tenderRefNumber,
    disclaimer:
      'Non-advisory civic readiness summary. Verify final dates, fees, and legal terms directly on the dated official procurement portal.',
    freshness,
    conflicts,
    staleThresholdDays: notice.effectiveDates?.staleAfterDays || DEFAULT_STALE_THRESHOLD_DAYS,
    formattedText: lines.join('\n'),
  };
}

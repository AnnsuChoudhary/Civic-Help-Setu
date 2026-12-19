/**
 * Public Hearing Notice and Citizen Objection Submission Readiness Hub Service (#3811)
 *
 * Implements:
 * - Jurisdiction-aware official notice catalogue & hearing details
 * - Explicit authority, geography, service category & effective period validation
 * - Source freshness/staleness, conflict, and incomplete-record detection
 * - Non-inference guardrails (never infer deadlines, eligibility, fees, or outcomes)
 * - Amendment & corrigendum timeline builder
 * - Structured objection drafting & proof-of-submission log
 * - Private user-entered case milestones & downloadable chronology (JSON & Markdown)
 * - Strict separation of official records vs. private-by-default community observations
 * - Human review queue for corrections, conflicts, outdated entries & duplicates + audit history
 * - Zero-credential / zero-sensitive-PII input enforcement
 */

import { safeHttpUrl, sanitizePlainText, sanitizeTextFields } from '../utils/safeContent.js';
import {
  RULE_STATUS,
  resolveRuleStatus,
  validateRuleTemporalRange,
} from './temporalJurisdictionRetrievalService.js';
import {
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  COMMUNITY_OBSERVATION_FIXTURES,
  EFFECTIVE_LIFECYCLE_STATUS,
  HUB_TRANSLATIONS,
  OBSERVATION_VISIBILITY,
  OFFICIAL_NOTICE_FIXTURES,
  PARTICIPANT_ROLES,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  PUBLIC_HEARING_GLOSSARY,
  REVIEW_QUEUE_FIXTURES,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  SCHEMA_VERSION,
  SERVICE_CATEGORIES,
  SOURCE_RECORD_KIND,
  STALE_VERIFICATION_DAYS,
  VERIFICATION_STATUS,
} from '../data/publicHearingObjectionData.js';

export {
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  EFFECTIVE_LIFECYCLE_STATUS,
  HUB_TRANSLATIONS,
  OBSERVATION_VISIBILITY,
  PARTICIPANT_ROLES,
  PLAIN_LANGUAGE_STEPS,
  PRIVACY_GUARDRAIL_NOTICE,
  PUBLIC_HEARING_GLOSSARY,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  ROLE_CHECKLISTS,
  SCHEMA_VERSION,
  SERVICE_CATEGORIES,
  SOURCE_RECORD_KIND,
  STALE_VERIFICATION_DAYS,
  VERIFICATION_STATUS,
};

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'reviewer',
  'moderator',
  'archivist',
  'admin',
]);

// Patterns for rejecting credentials & sensitive personal identifiers at input
const SENSITIVE_PII_PATTERNS = [
  { code: 'AADHAAR', label: 'Aadhaar number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', label: 'PAN number', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { code: 'PHONE', label: 'Phone number', regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { code: 'EMAIL', label: 'Email address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'VOTER_ID', label: 'Voter ID (EPIC)', regex: /\b[A-Z]{3}[0-9]{7}\b/ },
  { code: 'PASSPORT', label: 'Passport number', regex: /\b[A-PR-WY][0-9]{7}\b/ },
  { code: 'IFSC', label: 'Bank IFSC code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i },
  {
    code: 'CREDENTIAL',
    label: 'Password, OTP, or auth token',
    regex: /\b(?:otp|password|passcode|pin\s*code|secret[_-]?key|access[_-]?token|bearer\s+[a-z0-9._-]+|eyJ[a-z0-9_-]{6,})\b/i,
  },
];

/**
 * Inspects arbitrary input text or object for credentials or sensitive personal data.
 * @param {unknown} payload
 * @returns {{ safe: boolean, violations: string[] }}
 */
export function validateNoCredentialsOrSensitivePII(payload) {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload ?? '');
  const violations = [];
  for (const rule of SENSITIVE_PII_PATTERNS) {
    if (rule.regex.test(serialized)) {
      violations.push(rule.label);
    }
  }
  return {
    safe: violations.length === 0,
    violations,
  };
}

/**
 * Parses an ISO date or YYYY-MM-DD string anchored to noon IST (+05:30).
 * @param {string|number|Date|null|undefined} input
 * @returns {number} Epoch ms or NaN
 */
export function parseIstTimestamp(input) {
  if (input === null || input === undefined || input === '') return NaN;
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  if (input instanceof Date) return Number.isFinite(input.getTime()) ? input.getTime() : NaN;
  const raw = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T12:00:00+05:30`).getTime();
  }
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : NaN;
}

/**
 * Computes age in days between lastVerifiedAt and referenceDate.
 * @param {string|null|undefined} lastVerifiedAt
 * @param {string|number|Date} [referenceDate]
 * @returns {number|null}
 */
export function getVerificationAgeDays(lastVerifiedAt, referenceDate = '2026-12-19') {
  const verifiedTs = parseIstTimestamp(lastVerifiedAt);
  const refTs = parseIstTimestamp(referenceDate);
  if (!Number.isFinite(verifiedTs) || !Number.isFinite(refTs)) return null;
  return Math.floor((refTs - verifiedTs) / (1000 * 60 * 60 * 24));
}

function normalizeTokenText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function jaccardSimilarity(tokensA, tokensB) {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : Number((intersection / union).toFixed(3));
}

/**
 * Detects conflicting pairs across official notices (unlinked overlapping effective periods,
 * conflicting hearing dates/venues, or mismatched authority levels).
 * @param {Array<Object>} notices
 * @returns {Array<Object>}
 */
export function detectNoticeConflicts(notices = []) {
  const conflicts = [];
  for (let i = 0; i < notices.length; i += 1) {
    for (let j = i + 1; j < notices.length; j += 1) {
      const a = notices[i];
      const b = notices[j];
      if (!a || !b || a.id === b.id) continue;
      if (a.supersededBy === b.id || b.supersededBy === a.id) continue;
      if (a.supersedes === b.id || b.supersedes === a.id) continue;

      const sameJurisdiction =
        a.geography?.jurisdictionCode &&
        a.geography.jurisdictionCode === b.geography?.jurisdictionCode;
      const sameCategory = a.serviceCategory && a.serviceCategory === b.serviceCategory;
      const sameAuthority =
        a.authority?.name &&
        b.authority?.name &&
        a.authority.name.toLowerCase() === b.authority.name.toLowerCase();

      if (!sameJurisdiction || !sameCategory || !sameAuthority) continue;

      const aStart = parseIstTimestamp(a.effectivePeriod?.effectiveFrom);
      const aEnd = a.effectivePeriod?.effectiveTo
        ? parseIstTimestamp(a.effectivePeriod.effectiveTo)
        : Infinity;
      const bStart = parseIstTimestamp(b.effectivePeriod?.effectiveFrom);
      const bEnd = b.effectivePeriod?.effectiveTo
        ? parseIstTimestamp(b.effectivePeriod.effectiveTo)
        : Infinity;

      const overlaps =
        Number.isFinite(aStart) &&
        Number.isFinite(bStart) &&
        aStart <= bEnd &&
        bStart <= aEnd;

      const deadlineDiffers =
        a.effectivePeriod?.objectionDeadline &&
        b.effectivePeriod?.objectionDeadline &&
        a.effectivePeriod.objectionDeadline !== b.effectivePeriod.objectionDeadline;

      const venueDiffers =
        a.hearingDetails?.venue &&
        b.hearingDetails?.venue &&
        a.hearingDetails.venue !== b.hearingDetails.venue;

      if (overlaps && (deadlineDiffers || venueDiffers)) {
        conflicts.push({
          id: `conflict_${a.id}_${b.id}`,
          noticeIds: [a.id, b.id],
          noticeNumbers: [a.noticeNumber, b.noticeNumber],
          reason:
            'Overlapping effective periods for the same authority, geography, and category without an explicit supersession link, with differing deadlines or venues.',
          differences: {
            deadlines: [
              a.effectivePeriod?.objectionDeadline || 'Unknown',
              b.effectivePeriod?.objectionDeadline || 'Unknown',
            ],
            venues: [
              a.hearingDetails?.venue || 'Unknown',
              b.hearingDetails?.venue || 'Unknown',
            ],
          },
        });
      }
    }
  }
  return conflicts;
}

/**
 * Evaluates authoritative readiness for an official notice without ever inferring missing,
 * stale, or conflicting eligibility, deadlines, fees, or legal outcomes.
 *
 * @param {Object} notice
 * @param {Object} [options]
 * @param {string|number|Date} [options.asOfDate='2026-12-19']
 * @param {Array<Object>} [options.allNotices=[]]
 * @param {number} [options.staleDays=STALE_VERIFICATION_DAYS]
 * @returns {Object}
 */
export function evaluateNoticeAuthoritativeStatus(
  notice,
  { asOfDate = '2026-12-19', allNotices = [], staleDays = STALE_VERIFICATION_DAYS } = {}
) {
  if (!notice || typeof notice !== 'object') {
    return {
      isAuthoritativeCurrent: false,
      verificationState: VERIFICATION_STATUS.INCOMPLETE,
      lifecycleState: EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN,
      isStale: true,
      hasConflict: false,
      missingFields: ['notice'],
      deadlineDisplay: 'UNAVAILABLE',
      eligibilityDisplay: 'UNKNOWN',
      feeDisplay: 'UNKNOWN',
      outcomeDisplay: 'Never inferred without a current verified authoritative source.',
      warnings: ['Notice record is missing or malformed.'],
    };
  }

  // Community observations are NEVER authoritative official records
  if (notice.recordKind === SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION) {
    return {
      isAuthoritativeCurrent: false,
      verificationState: VERIFICATION_STATUS.UNVERIFIED,
      lifecycleState: EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN,
      isStale: false,
      hasConflict: false,
      missingFields: ['officialRecord'],
      deadlineDisplay: 'UNAVAILABLE',
      eligibilityDisplay: 'UNKNOWN',
      feeDisplay: 'UNKNOWN',
      outcomeDisplay: 'Community observations never determine deadlines, eligibility, or legal outcomes.',
      warnings: ['Non-official community observation.'],
    };
  }

  const safeUrl = safeHttpUrl(notice.officialSourceUrl);
  const missingFields = [];
  if (!safeUrl) missingFields.push('officialSourceUrl');
  if (!notice.authority?.name) missingFields.push('authority.name');
  if (!notice.geography?.state && notice.geography?.jurisdictionLevel !== 'national') {
    missingFields.push('geography.state');
  }
  if (!notice.effectivePeriod?.publicationDate) missingFields.push('effectivePeriod.publicationDate');
  if (!notice.effectivePeriod?.effectiveFrom) missingFields.push('effectivePeriod.effectiveFrom');
  if (!notice.effectivePeriod?.lastVerifiedAt) missingFields.push('effectivePeriod.lastVerifiedAt');
  if (!notice.effectivePeriod?.objectionDeadline) missingFields.push('effectivePeriod.objectionDeadline');
  if (!notice.hearingDetails?.scheduledDate) missingFields.push('hearingDetails.scheduledDate');
  if (!notice.hearingDetails?.venue) missingFields.push('hearingDetails.venue');
  if (!notice.eligibilityRule) missingFields.push('eligibilityRule');
  if (!notice.statutoryFee) missingFields.push('statutoryFee');

  const temporalCheck = validateRuleTemporalRange({
    effectiveFrom: notice.effectivePeriod?.effectiveFrom,
    effectiveTo: notice.effectivePeriod?.effectiveTo || null,
  });

  const refTs = parseIstTimestamp(asOfDate);
  let lifecycleState = EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN;
  if (notice.supersededBy) {
    lifecycleState = EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED;
  } else if (temporalCheck.valid && Number.isFinite(refTs)) {
    const ruleStatus = resolveRuleStatus(
      {
        effectiveFrom: notice.effectivePeriod?.effectiveFrom,
        effectiveTo: notice.effectivePeriod?.effectiveTo || null,
        supersededBy: notice.supersededBy || null,
      },
      refTs
    );
    if (ruleStatus === RULE_STATUS.CURRENT) lifecycleState = EFFECTIVE_LIFECYCLE_STATUS.CURRENT;
    else if (ruleStatus === RULE_STATUS.HISTORICAL) lifecycleState = EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL;
    else if (ruleStatus === RULE_STATUS.FUTURE_EFFECTIVE) {
      lifecycleState = EFFECTIVE_LIFECYCLE_STATUS.FUTURE_EFFECTIVE;
    }
  }

  const verificationAgeDays = getVerificationAgeDays(notice.effectivePeriod?.lastVerifiedAt, asOfDate);
  const isStale =
    notice.verificationStatus === VERIFICATION_STATUS.STALE ||
    verificationAgeDays === null ||
    verificationAgeDays > staleDays;

  const detectedConflicts =
    allNotices.length > 0
      ? detectNoticeConflicts(allNotices).filter((c) => c.noticeIds.includes(notice.id))
      : [];
  const hasConflict =
    notice.verificationStatus === VERIFICATION_STATUS.CONFLICTING || detectedConflicts.length > 0;

  let verificationState = VERIFICATION_STATUS.VERIFIED;
  if (hasConflict) {
    verificationState = VERIFICATION_STATUS.CONFLICTING;
  } else if (!safeUrl || !temporalCheck.valid || missingFields.includes('effectivePeriod.publicationDate')) {
    verificationState = VERIFICATION_STATUS.INCOMPLETE;
  } else if (isStale) {
    verificationState = VERIFICATION_STATUS.STALE;
  } else if (notice.verificationStatus === VERIFICATION_STATUS.UNVERIFIED) {
    verificationState = VERIFICATION_STATUS.UNVERIFIED;
  } else if (notice.verificationStatus === VERIFICATION_STATUS.INCOMPLETE) {
    verificationState = VERIFICATION_STATUS.INCOMPLETE;
  }

  const isAuthoritativeCurrent =
    verificationState === VERIFICATION_STATUS.VERIFIED &&
    lifecycleState === EFFECTIVE_LIFECYCLE_STATUS.CURRENT &&
    Boolean(safeUrl) &&
    temporalCheck.valid;

  const warnings = [];
  if (!safeUrl) warnings.push('Missing or invalid official source URL.');
  if (!temporalCheck.valid) warnings.push(`Invalid effective period: ${temporalCheck.error}`);
  if (isStale) {
    warnings.push(
      verificationAgeDays === null
        ? 'Missing verification date; source freshness is unknown.'
        : `Source last verified ${verificationAgeDays} days ago (exceeds ${staleDays}-day threshold).`
    );
  }
  if (hasConflict) warnings.push('Conflicting official notice details detected; requires human review.');
  if (lifecycleState === EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED) {
    warnings.push(`Superseded by ${notice.supersededBy}.`);
  }
  if (lifecycleState === EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL) {
    warnings.push('Effective period has ended (historical record).');
  }
  if (missingFields.length > 0) {
    warnings.push(`Unavailable fields: ${missingFields.join(', ')}.`);
  }

  const canDisplayAuthoritativeDetails = isAuthoritativeCurrent;

  const deadlineDisplay =
    canDisplayAuthoritativeDetails && notice.effectivePeriod?.objectionDeadline
      ? notice.effectivePeriod.objectionDeadline
      : 'UNAVAILABLE — Not confirmed by a current, non-conflicting authoritative source';

  const eligibilityDisplay =
    canDisplayAuthoritativeDetails && notice.eligibilityRule
      ? notice.eligibilityRule
      : 'UNKNOWN — Cannot infer eligibility without a current verified authoritative source';

  const feeDisplay =
    canDisplayAuthoritativeDetails && notice.statutoryFee && !/^unknown/i.test(notice.statutoryFee)
      ? notice.statutoryFee
      : 'UNKNOWN — Statutory fee not confirmed by a current verified authoritative source';

  const outcomeDisplay = canDisplayAuthoritativeDetails
    ? `${notice.legalOutcomeNote || 'Procedural note only.'} Filing an objection does not guarantee a legal outcome.`
    : 'UNAVAILABLE — Legal outcomes are never inferred without a current verified authoritative source.';

  return {
    isAuthoritativeCurrent,
    verificationState,
    lifecycleState,
    isStale,
    hasConflict,
    conflicts: detectedConflicts,
    verificationAgeDays,
    safeSourceUrl: safeUrl,
    missingFields,
    deadlineDisplay,
    eligibilityDisplay,
    feeDisplay,
    outcomeDisplay,
    warnings,
  };
}

/**
 * Queries official notices strictly respecting jurisdiction isolation.
 * Community observations are never returned by this function.
 */
export function queryOfficialNotices(
  notices = OFFICIAL_NOTICE_FIXTURES,
  {
    jurisdictionLevel = 'all',
    state = 'all',
    district = 'all',
    serviceCategory = 'all',
    query = '',
    asOfDate = '2026-12-19',
    includeHistorical = false,
    includeNational = false,
  } = {}
) {
  const q = sanitizePlainText(query, { max: 120, multiline: false }).toLowerCase();

  return notices
    .filter((notice) => notice && notice.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD)
    .map((notice) => ({
      ...notice,
      evaluation: evaluateNoticeAuthoritativeStatus(notice, { asOfDate, allNotices: notices }),
    }))
    .filter((item) => {
      const { evaluation, geography } = item;
      if (
        !includeHistorical &&
        (evaluation.lifecycleState === EFFECTIVE_LIFECYCLE_STATUS.HISTORICAL ||
          evaluation.lifecycleState === EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED)
      ) {
        return false;
      }

      if (jurisdictionLevel !== 'all' && geography?.jurisdictionLevel !== jurisdictionLevel) {
        return false;
      }

      if (state !== 'all') {
        const isNational = geography?.jurisdictionLevel === 'national';
        const stateMatch = geography?.state === state;
        if (!stateMatch && !(includeNational && isNational)) {
          return false;
        }
      }

      if (district !== 'all' && geography?.district !== district) {
        return false;
      }

      if (serviceCategory !== 'all' && item.serviceCategory !== serviceCategory) {
        return false;
      }

      if (q) {
        const haystack = [
          item.noticeNumber,
          item.title,
          item.plainSummary,
          item.authority?.name,
          item.geography?.state,
          item.geography?.district,
          item.geography?.localBody,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
}

/**
 * Builds an ordered amendment and supersession timeline for a notice.
 */
export function buildAmendmentTimeline(notice, allNotices = OFFICIAL_NOTICE_FIXTURES) {
  if (!notice) return [];
  const entries = Array.isArray(notice.amendmentHistory) ? [...notice.amendmentHistory] : [];

  if (notice.supersedes) {
    const prev = allNotices.find((n) => n.id === notice.supersedes);
    entries.push({
      amendmentId: `link_prev_${notice.supersedes}`,
      type: 'PRIOR_SUPERCEDED_NOTICE',
      referenceNo: prev?.noticeNumber || notice.supersedes,
      date: prev?.effectivePeriod?.publicationDate || 'Unknown',
      summary: prev ? `Prior notice: ${prev.title}` : `Supersedes ${notice.supersedes}`,
      officialSourceUrl: safeHttpUrl(prev?.officialSourceUrl || ''),
    });
  }

  if (notice.supersededBy) {
    const next = allNotices.find((n) => n.id === notice.supersededBy);
    entries.push({
      amendmentId: `link_next_${notice.supersededBy}`,
      type: 'SUPERSEDED_BY',
      referenceNo: next?.noticeNumber || notice.supersededBy,
      date: next?.effectivePeriod?.publicationDate || 'Unknown',
      summary: next ? `Replaced by: ${next.title}` : `Superseded by ${notice.supersededBy}`,
      officialSourceUrl: safeHttpUrl(next?.officialSourceUrl || ''),
    });
  }

  return entries.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
}

/**
 * Checks if a candidate community observation duplicates an existing report.
 */
export function detectDuplicateObservation(candidate, existingObservations = []) {
  if (!candidate || !candidate.title) return null;
  const candTokens = normalizeTokenText(`${candidate.title} ${candidate.description || ''}`);

  for (const obs of existingObservations) {
    if (!obs || obs.id === candidate.id) continue;
    if (obs.visibility === OBSERVATION_VISIBILITY.REJECTED) continue;
    if (obs.noticeId !== candidate.noticeId) continue;

    const obsTokens = normalizeTokenText(`${obs.title} ${obs.description || ''}`);
    const similarity = jaccardSimilarity(candTokens, obsTokens);
    const sameType = obs.observationType === candidate.observationType;
    if ((sameType && similarity >= 0.45) || similarity >= 0.65) {
      return {
        duplicateOfId: obs.id,
        similarity,
        matchedTitle: obs.title,
      };
    }
  }
  return null;
}

/**
 * Formats downloadable chronology (JSON & Markdown) combining official notice provenance,
 * amendment history, user-entered private milestones, objection drafts, and proof logs.
 */
export function buildCaseChronology({
  notice,
  milestones = [],
  drafts = [],
  proofs = [],
  includePrivateNotes = true,
  asOfDate = '2026-12-19',
} = {}) {
  const evaluation = evaluateNoticeAuthoritativeStatus(notice, { asOfDate });
  const events = [];

  if (notice) {
    if (notice.effectivePeriod?.publicationDate) {
      events.push({
        date: notice.effectivePeriod.publicationDate,
        kind: 'OFFICIAL_PUBLICATION',
        visibility: 'OFFICIAL',
        title: `Official Notice Published: ${notice.noticeNumber}`,
        detail: notice.title,
        sourceUrl: evaluation.safeSourceUrl || 'Unavailable',
      });
    }
    for (const amd of buildAmendmentTimeline(notice)) {
      events.push({
        date: amd.date || 'Unknown',
        kind: `OFFICIAL_${amd.type}`,
        visibility: 'OFFICIAL',
        title: `${amd.type}: ${amd.referenceNo}`,
        detail: amd.summary,
        sourceUrl: amd.officialSourceUrl || 'Unavailable',
      });
    }
    if (notice.hearingDetails?.scheduledDate) {
      events.push({
        date: notice.hearingDetails.scheduledDate,
        kind: 'OFFICIAL_HEARING_SCHEDULED',
        visibility: 'OFFICIAL',
        title: 'Scheduled Public Hearing',
        detail: `${notice.hearingDetails.venue || 'Venue unknown'} (${notice.hearingDetails.timeWindow || 'Time unknown'})`,
        sourceUrl: evaluation.safeSourceUrl || 'Unavailable',
      });
    }
  }

  for (const ms of milestones) {
    if (notice && ms.noticeId !== notice.id) continue;
    events.push({
      date: ms.date || 'Unknown',
      kind: 'CITIZEN_MILESTONE',
      visibility: 'PRIVATE',
      title: ms.title,
      detail: includePrivateNotes ? ms.notes || '' : '[Private note omitted from export]',
      sourceUrl: '',
    });
  }

  for (const draft of drafts) {
    if (notice && draft.noticeId !== notice.id) continue;
    events.push({
      date: (draft.createdAt || '').slice(0, 10) || 'Unknown',
      kind: 'OBJECTION_DRAFT',
      visibility: 'PRIVATE',
      title: `Objection Draft Prepared (${draft.roleId || 'Citizen'})`,
      detail: `Clause: ${draft.clauseReference || 'Unspecified'} — ${draft.requestedModification || ''}`,
      sourceUrl: '',
    });
  }

  for (const proof of proofs) {
    if (notice && proof.noticeId !== notice.id) continue;
    events.push({
      date: proof.submittedDate || 'Unknown',
      kind: 'SUBMISSION_PROOF',
      visibility: 'PRIVATE',
      title: `Submission Proof Logged (${proof.channel})`,
      detail: `Masked Ref: ${proof.maskedReceiptRef} — ${proof.disclaimer}`,
      sourceUrl: '',
    });
  }

  events.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Citizen-prepared readiness chronology. Does not certify legal filing acceptance or statutory outcomes.',
    noticeSummary: notice
      ? {
          id: notice.id,
          noticeNumber: notice.noticeNumber,
          title: notice.title,
          authority: notice.authority?.name || 'Unknown',
          jurisdiction: notice.geography?.jurisdictionCode || 'Unknown',
          verificationState: evaluation.verificationState,
          lifecycleState: evaluation.lifecycleState,
          officialSourceUrl: evaluation.safeSourceUrl || 'Unavailable',
          publicationDate: notice.effectivePeriod?.publicationDate || 'Unknown',
          lastVerifiedAt: notice.effectivePeriod?.lastVerifiedAt || 'Unknown',
        }
      : null,
    includePrivateNotes,
    events,
  };
}

export function exportChronologyJson(chronology) {
  return JSON.stringify(chronology, null, 2);
}

export function exportChronologyMarkdown(chronology) {
  const lines = [
    '# Citizen Objection & Public Hearing Chronology',
    '',
    `> ${chronology.disclaimer}`,
    '',
  ];
  if (chronology.noticeSummary) {
    const n = chronology.noticeSummary;
    lines.push(
      `## Official Notice: ${n.noticeNumber} — ${n.title}`,
      `- Authority: ${n.authority}`,
      `- Jurisdiction: ${n.jurisdiction}`,
      `- Verification Status: ${n.verificationState} (${n.lifecycleState})`,
      `- Publication Date: ${n.publicationDate} | Last Verified: ${n.lastVerifiedAt}`,
      `- Official Source URL: ${n.officialSourceUrl}`,
      ''
    );
  }
  lines.push('## Timeline Events', '');
  if (!chronology.events.length) {
    lines.push('_No chronology events recorded yet._');
  } else {
    for (const ev of chronology.events) {
      lines.push(`- **${ev.date}** [${ev.visibility}] **${ev.title}**${ev.detail ? ` — ${ev.detail}` : ''}`);
    }
  }
  return lines.join('\n');
}

/**
 * Stateful store managing notices, private milestones, drafts, submission proofs,
 * private-by-default community observations, human review queue, and audit history.
 */
export class PublicHearingObjectionStore {
  constructor() {
    this.notices = new Map();
    this.observations = new Map();
    this.reviewQueue = new Map();
    this.milestones = [];
    this.drafts = [];
    this.proofs = [];
    this.auditHistory = [];
    this.reset();
  }

  reset() {
    this.notices.clear();
    this.observations.clear();
    this.reviewQueue.clear();
    this.milestones = [];
    this.drafts = [];
    this.proofs = [];
    this.auditHistory = [];

    for (const notice of OFFICIAL_NOTICE_FIXTURES) {
      this.notices.set(notice.id, structuredClone(notice));
    }
    for (const obs of COMMUNITY_OBSERVATION_FIXTURES) {
      this.observations.set(obs.id, structuredClone(obs));
    }
    for (const item of REVIEW_QUEUE_FIXTURES) {
      this.reviewQueue.set(item.id, structuredClone(item));
    }

    this._appendAudit({
      action: 'STORE_INITIALIZED',
      actorId: 'system',
      targetType: 'CATALOGUE',
      targetId: 'fixtures',
      detail: `Loaded ${this.notices.size} official notice fixtures and ${this.reviewQueue.size} review queue entries.`,
    });
  }

  _appendAudit({ action, actorId, targetType, targetId, detail }) {
    this.auditHistory.push({
      auditId: `aud_${this.auditHistory.length + 1}_${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: sanitizePlainText(action, { max: 80, multiline: false }),
      actorId: sanitizePlainText(actorId || 'unknown', { max: 60, multiline: false }),
      targetType: sanitizePlainText(targetType, { max: 60, multiline: false }),
      targetId: sanitizePlainText(targetId, { max: 80, multiline: false }),
      detail: sanitizePlainText(detail, { max: 400, multiline: false }),
    });
  }

  getAllNotices() {
    return Array.from(this.notices.values());
  }

  getNoticeById(noticeId) {
    return this.notices.get(noticeId) || null;
  }

  createStructuredObjectionDraft(input, actorId = 'citizen_anon') {
    const clean = sanitizeTextFields(input || {});
    const piiCheck = validateNoCredentialsOrSensitivePII(clean);
    if (!piiCheck.safe) {
      throw new Error(
        `Privacy guard rejected sensitive data or credentials (${piiCheck.violations.join(', ')}). Remove personal IDs before saving.`
      );
    }

    const notice = this.notices.get(clean.noticeId);
    if (!notice) {
      throw new Error('Selected official notice could not be found.');
    }
    if (!clean.clauseReference || !clean.factualGrounds || !clean.requestedModification) {
      throw new Error('Clause reference, factual grounds, and requested modification are required.');
    }

    const evaluation = evaluateNoticeAuthoritativeStatus(notice, {
      allNotices: this.getAllNotices(),
    });

    const draft = {
      id: `draft_${Date.now()}_${this.drafts.length + 1}`,
      noticeId: notice.id,
      noticeNumber: notice.noticeNumber,
      actorId: sanitizePlainText(actorId, { max: 60, multiline: false }),
      roleId: PARTICIPANT_ROLES[clean.roleId]?.id || PARTICIPANT_ROLES.RESIDENT_CITIZEN.id,
      clauseReference: clean.clauseReference,
      factualGrounds: clean.factualGrounds,
      requestedModification: clean.requestedModification,
      supportingCitation: clean.supportingCitation || notice.officialSourceUrl || 'Source URL unavailable',
      authoritativeWarning: evaluation.isAuthoritativeCurrent
        ? ''
        : `Preparatory draft only — source status is ${evaluation.verificationState} (${evaluation.lifecycleState}). Verify current notice before filing.`,
      visibility: OBSERVATION_VISIBILITY.PRIVATE,
      createdAt: new Date().toISOString(),
    };

    this.drafts.push(draft);
    this._appendAudit({
      action: 'OBJECTION_DRAFT_CREATED',
      actorId,
      targetType: 'OBJECTION_DRAFT',
      targetId: draft.id,
      detail: `Created private objection draft for ${notice.noticeNumber} (${draft.roleId}).`,
    });
    return draft;
  }

  createSubmissionProofEntry(input, actorId = 'citizen_anon') {
    const clean = sanitizeTextFields(input || {});
    const piiCheck = validateNoCredentialsOrSensitivePII(clean);
    if (!piiCheck.safe) {
      throw new Error(
        `Privacy guard rejected sensitive data or credentials (${piiCheck.violations.join(', ')}). Log only masked diary or receipt references.`
      );
    }

    const notice = this.notices.get(clean.noticeId);
    if (!notice) {
      throw new Error('Official notice not found for proof logging.');
    }
    if (!clean.channel || !clean.submittedDate || !clean.maskedReceiptRef) {
      throw new Error('Submission channel, date, and masked receipt/diary reference are required.');
    }

    const entry = {
      id: `proof_${Date.now()}_${this.proofs.length + 1}`,
      noticeId: notice.id,
      noticeNumber: notice.noticeNumber,
      actorId: sanitizePlainText(actorId, { max: 60, multiline: false }),
      channel: clean.channel,
      submittedDate: clean.submittedDate,
      maskedReceiptRef: clean.maskedReceiptRef,
      officeDesk: clean.officeDesk || 'Not specified',
      notes: clean.notes || '',
      visibility: OBSERVATION_VISIBILITY.PRIVATE,
      disclaimer:
        'Citizen-recorded submission reference. Civic Help Setu does not verify official portal or counter acceptance.',
      createdAt: new Date().toISOString(),
    };

    this.proofs.push(entry);
    this._appendAudit({
      action: 'SUBMISSION_PROOF_LOGGED',
      actorId,
      targetType: 'SUBMISSION_PROOF',
      targetId: entry.id,
      detail: `Logged private submission proof for ${notice.noticeNumber} via ${entry.channel}.`,
    });
    return entry;
  }

  addCaseMilestone(input, actorId = 'citizen_anon') {
    const clean = sanitizeTextFields(input || {});
    const piiCheck = validateNoCredentialsOrSensitivePII(clean);
    if (!piiCheck.safe) {
      throw new Error(
        `Privacy guard rejected sensitive data or credentials (${piiCheck.violations.join(', ')}).`
      );
    }
    if (!clean.noticeId || !clean.title || !clean.date) {
      throw new Error('Notice ID, milestone title, and date are required.');
    }
    const milestone = {
      id: `ms_${Date.now()}_${this.milestones.length + 1}`,
      noticeId: clean.noticeId,
      actorId: sanitizePlainText(actorId, { max: 60, multiline: false }),
      milestoneType: clean.milestoneType || 'notice_reviewed',
      title: clean.title,
      date: clean.date,
      notes: clean.notes || '',
      visibility: OBSERVATION_VISIBILITY.PRIVATE,
      createdAt: new Date().toISOString(),
    };
    this.milestones.push(milestone);
    return milestone;
  }

  deleteCaseMilestone(milestoneId, actorId = 'citizen_anon') {
    const idx = this.milestones.findIndex(
      (m) => m.id === milestoneId && m.actorId === actorId
    );
    if (idx === -1) return false;
    this.milestones.splice(idx, 1);
    return true;
  }

  /**
   * Creates a community observation that is STRICTLY PRIVATE by default.
   */
  createCommunityObservation(input, actorId = 'citizen_anon') {
    const clean = sanitizeTextFields(input || {});
    const piiCheck = validateNoCredentialsOrSensitivePII(clean);
    if (!piiCheck.safe) {
      throw new Error(
        `Privacy guard rejected sensitive data or credentials (${piiCheck.violations.join(', ')}).`
      );
    }
    if (!clean.noticeId || !clean.title || !clean.description) {
      throw new Error('Notice ID, observation title, and description are required.');
    }
    if (!this.notices.has(clean.noticeId)) {
      throw new Error('Target notice does not exist.');
    }

    const duplicate = detectDuplicateObservation(
      clean,
      Array.from(this.observations.values())
    );

    const observation = {
      id: `obs_${Date.now()}_${this.observations.size + 1}`,
      recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
      noticeId: clean.noticeId,
      title: clean.title,
      observationType: clean.observationType || 'GENERAL_FIELD_NOTE',
      description: clean.description,
      geography: clean.geography || {},
      observedDate: clean.observedDate || new Date().toISOString().slice(0, 10),
      submittedByActorId: sanitizePlainText(actorId, { max: 60, multiline: false }),
      visibility: OBSERVATION_VISIBILITY.PRIVATE,
      moderationNote: '',
      duplicateWarning: duplicate,
      createdAt: new Date().toISOString(),
    };

    this.observations.set(observation.id, observation);
    this._appendAudit({
      action: 'OBSERVATION_CREATED_PRIVATE',
      actorId,
      targetType: 'COMMUNITY_OBSERVATION',
      targetId: observation.id,
      detail: `Created private observation for ${clean.noticeId}.`,
    });
    return observation;
  }

  /**
   * Explicitly shares a private user observation to the moderation queue.
   */
  shareObservationForModeration(observationId, actorId = 'citizen_anon') {
    const obs = this.observations.get(observationId);
    if (!obs) throw new Error('Observation not found.');
    if (obs.submittedByActorId !== actorId) {
      throw new Error('Authorization Error: Only the submitting user can share this private observation.');
    }
    if (obs.visibility !== OBSERVATION_VISIBILITY.PRIVATE) {
      return obs;
    }

    const duplicate = detectDuplicateObservation(obs, Array.from(this.observations.values()));
    obs.visibility = OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION;
    obs.duplicateWarning = duplicate;

    if (duplicate) {
      this.submitReviewQueueItem(
        {
          queueType: REVIEW_QUEUE_TYPE.DUPLICATE_REPORT,
          noticeId: obs.noticeId,
          summary: `Potential duplicate community observation "${obs.title}" (matches "${duplicate.matchedTitle}", similarity ${duplicate.similarity}).`,
          evidence: `Observation ${obs.id} vs ${duplicate.duplicateOfId}`,
        },
        actorId
      );
    }

    this._appendAudit({
      action: 'OBSERVATION_SHARED_FOR_MODERATION',
      actorId,
      targetType: 'COMMUNITY_OBSERVATION',
      targetId: obs.id,
      detail: duplicate
        ? `Shared for moderation with duplicate flag (${duplicate.duplicateOfId}).`
        : 'Shared from private state to moderation queue.',
    });
    return obs;
  }

  moderateCommunityObservation(observationId, decision, moderator = {}, rationale = '') {
    const role = String(moderator.role || '').toLowerCase();
    if (!ALLOWED_REVIEWER_ROLES.includes(role)) {
      throw new Error('Authorization Error: Moderator or reviewer role required.');
    }
    const obs = this.observations.get(observationId);
    if (!obs) throw new Error('Observation not found.');
    if (obs.visibility === OBSERVATION_VISIBILITY.PRIVATE) {
      throw new Error('Cannot moderate an observation that has not been shared by the user.');
    }
    if (!rationale || !String(rationale).trim()) {
      throw new Error('Moderation rationale is required.');
    }

    obs.visibility =
      decision === 'APPROVE'
        ? OBSERVATION_VISIBILITY.MODERATED_PUBLIC
        : OBSERVATION_VISIBILITY.REJECTED;
    obs.moderationNote = sanitizePlainText(rationale, { max: 300, multiline: false });

    this._appendAudit({
      action: `OBSERVATION_MODERATED_${decision}`,
      actorId: moderator.userId || role,
      targetType: 'COMMUNITY_OBSERVATION',
      targetId: obs.id,
      detail: obs.moderationNote,
    });
    return obs;
  }

  listVisibleObservations({ actorId = 'citizen_anon', noticeId = null } = {}) {
    return Array.from(this.observations.values()).filter((obs) => {
      if (noticeId && obs.noticeId !== noticeId) return false;
      if (obs.visibility === OBSERVATION_VISIBILITY.MODERATED_PUBLIC) return true;
      return obs.submittedByActorId === actorId;
    });
  }

  submitReviewQueueItem(input, actorId = 'citizen_anon') {
    const clean = sanitizeTextFields(input || {});
    const piiCheck = validateNoCredentialsOrSensitivePII(clean);
    if (!piiCheck.safe) {
      throw new Error(
        `Privacy guard rejected sensitive data (${piiCheck.violations.join(', ')}).`
      );
    }
    if (!clean.queueType || !clean.noticeId || !clean.summary) {
      throw new Error('Queue type, noticeId, and summary are required.');
    }

    // Prevent duplicate pending reports for the exact same notice/type/summary
    for (const existing of this.reviewQueue.values()) {
      if (
        existing.status === REVIEW_QUEUE_STATUS.PENDING_REVIEW &&
        existing.noticeId === clean.noticeId &&
        existing.queueType === clean.queueType &&
        existing.summary.toLowerCase() === clean.summary.toLowerCase()
      ) {
        return { item: existing, deduplicated: true };
      }
    }

    const item = {
      id: `rev_${Date.now()}_${this.reviewQueue.size + 1}`,
      queueType: REVIEW_QUEUE_TYPE[clean.queueType] || REVIEW_QUEUE_TYPE.CORRECTION,
      status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
      noticeId: clean.noticeId,
      relatedNoticeId: clean.relatedNoticeId || null,
      summary: clean.summary,
      evidence: clean.evidence || '',
      submittedBy: sanitizePlainText(actorId, { max: 60, multiline: false }),
      createdAt: new Date().toISOString(),
      resolution: null,
    };
    this.reviewQueue.set(item.id, item);
    this._appendAudit({
      action: 'REVIEW_QUEUE_ITEM_SUBMITTED',
      actorId,
      targetType: 'REVIEW_QUEUE',
      targetId: item.id,
      detail: `[${item.queueType}] ${item.summary}`,
    });
    return { item, deduplicated: false };
  }

  resolveReviewQueueItem(queueId, resolutionStatus, reviewer = {}, rationale = '') {
    const role = String(reviewer.role || '').toLowerCase();
    if (!ALLOWED_REVIEWER_ROLES.includes(role)) {
      throw new Error('Authorization Error: Reviewer role required to resolve queue items.');
    }
    const item = this.reviewQueue.get(queueId);
    if (!item) throw new Error('Review queue item not found.');
    if (!rationale || !String(rationale).trim()) {
      throw new Error('A written review rationale is required.');
    }
    if (!Object.values(REVIEW_QUEUE_STATUS).includes(resolutionStatus)) {
      throw new Error('Invalid review resolution status.');
    }

    item.status = resolutionStatus;
    item.resolution = {
      resolvedBy: sanitizePlainText(reviewer.userId || role, { max: 60, multiline: false }),
      role,
      rationale: sanitizePlainText(rationale, { max: 400, multiline: false }),
      resolvedAt: new Date().toISOString(),
    };

    // Update target notice verification status where applicable (without deleting history)
    const notice = this.notices.get(item.noticeId);
    if (notice) {
      if (resolutionStatus === REVIEW_QUEUE_STATUS.MARKED_OUTDATED) {
        notice.verificationStatus = VERIFICATION_STATUS.STALE;
      } else if (resolutionStatus === REVIEW_QUEUE_STATUS.RESOLVED_CONFLICT) {
        notice.verificationStatus = VERIFICATION_STATUS.VERIFIED;
        notice.effectivePeriod.lastVerifiedAt = new Date().toISOString().slice(0, 10);
      }
    }

    this._appendAudit({
      action: `REVIEW_QUEUE_${resolutionStatus}`,
      actorId: reviewer.userId || role,
      targetType: 'REVIEW_QUEUE',
      targetId: item.id,
      detail: item.resolution.rationale,
    });
    return item;
  }

  listReviewQueue(statusFilter = 'all') {
    const items = Array.from(this.reviewQueue.values());
    if (statusFilter === 'all') return items;
    return items.filter((item) => item.status === statusFilter);
  }

  getAuditHistory() {
    return [...this.auditHistory];
  }
}

export const publicHearingObjectionStore = new PublicHearingObjectionStore();

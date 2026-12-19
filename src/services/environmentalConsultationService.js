/**
 * Workflow and domain service for Environmental Public Consultation
 * Impact Comment Builder (#3812).
 *
 * Guarantees:
 * - Explicit modeling of authority, geography, service category, and effective period.
 * - Source freshness evaluation (fresh / aging / stale / unknown) and conflict detection.
 * - Strict non-inference: never infers eligibility, deadlines, compensation, or legal outcomes.
 * - Official vs community-submitted data separation (`official_verified` vs `community_observation`).
 * - Privacy-by-default: user observations and milestones stay `private` unless explicitly shared and moderated.
 * - Credential and PII guard blocking passwords, OTPs, JWTs, Aadhaar, PAN, bank numbers, phones, and emails.
 * - Full audit trail for submissions, response tracking, and human review decisions.
 */

import {
  AGING_THRESHOLD_DAYS,
  CONSULTATION_GLOSSARY,
  CONSULTATION_JURISDICTIONS,
  CONSULTATION_MESSAGES,
  DATA_ORIGINS,
  EIA_DOCUMENT_CITATIONS,
  IMPACT_DOMAINS,
  INITIAL_REVIEW_QUEUE,
  OFFICIAL_HOST_ALLOWLIST_SUFFIXES,
  PARTICIPANT_ROLES,
  PLAIN_LANGUAGE_STEPS,
  RESPONSE_STATUSES,
  REVIEW_QUEUE_STATUSES,
  ROLE_CHECKLISTS,
  STALE_THRESHOLD_DAYS,
  VISIBILITY_LEVELS,
} from '../data/environmentalConsultationData.js';
import {
  readConsultationState,
  writeConsultationState,
} from './environmentalConsultationStorage.js';

const SENSITIVE_PATTERNS = [
  { code: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i, label: 'bearer/JWT token' },
  { code: 'AADHAAR_NUMBER', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/, label: '12-digit Aadhaar-like number' },
  { code: 'PAN_NUMBER', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/, label: 'PAN identifier' },
  { code: 'CREDENTIAL_SECRET', regex: /\b(?:password|passcode|otp|pin|secret_?key|auth_?token)\b\s*[:=]?\s*\S+/i, label: 'credential/OTP/secret' },
  { code: 'BANK_ACCOUNT', regex: /\b(?:account\s*(?:no|number)|ifsc)\b\s*[:=]?\s*[A-Za-z0-9]{6,}/i, label: 'bank account detail' },
  { code: 'EMAIL_ADDRESS', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, label: 'email address' },
  { code: 'PHONE_NUMBER', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/, label: 'phone number' },
];

const AUTHORIZED_REVIEWER_ROLES = ['moderator', 'admin', 'legal_reviewer'];

function cleanText(value, maxLen = 600) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function normalizeTokenSet(text) {
  return new Set(
    cleanText(text, 400)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((token) => token.length > 2)
  );
}

function jaccardSimilarity(textA, textB) {
  const a = normalizeTokenSet(textA);
  const b = normalizeTokenSet(textB);
  if (!a.size || !b.size) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms);
}

export function daysBetweenIso(earlierIso, laterDate = new Date()) {
  if (!isIsoDate(earlierIso)) return null;
  const startMs = Date.parse(`${earlierIso}T00:00:00Z`);
  const endMs =
    laterDate instanceof Date
      ? laterDate.getTime()
      : isIsoDate(laterDate)
        ? Date.parse(`${laterDate}T00:00:00Z`)
        : Date.parse(String(laterDate));
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
  return Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24));
}

export function isOfficialGovUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return OFFICIAL_HOST_ALLOWLIST_SUFFIXES.some((suffix) => host === suffix.slice(1) || host.endsWith(suffix));
  } catch {
    return false;
  }
}

export function scanSensitiveConsultationInput(text) {
  const input = typeof text === 'string' ? text : '';
  const findings = [];
  let redactedText = input;

  for (const rule of SENSITIVE_PATTERNS) {
    if (rule.regex.test(input)) {
      findings.push({ code: rule.code, label: rule.label });
      const globalRegex = new RegExp(rule.regex.source, rule.regex.flags.includes('g') ? rule.regex.flags : `${rule.regex.flags}g`);
      redactedText = redactedText.replace(globalRegex, `[REDACTED_${rule.code}]`);
    }
  }

  return {
    blocked: findings.length > 0,
    findings,
    redactedText,
  };
}

function validateFieldsNoSensitiveData(fieldMap) {
  const allFindings = [];
  for (const [fieldName, value] of Object.entries(fieldMap)) {
    const check = scanSensitiveConsultationInput(value);
    if (check.blocked) {
      for (const finding of check.findings) {
        allFindings.push({ field: fieldName, ...finding });
      }
    }
  }
  return allFindings;
}

export function evaluateSourceFreshness(verificationDate, asOfDate = new Date()) {
  if (!isIsoDate(verificationDate)) {
    return { freshness: 'unknown', daysSinceVerification: null };
  }
  const days = daysBetweenIso(verificationDate, asOfDate);
  if (days === null || days < 0) {
    return { freshness: 'unknown', daysSinceVerification: days };
  }
  if (days > STALE_THRESHOLD_DAYS) {
    return { freshness: 'stale', daysSinceVerification: days };
  }
  if (days > AGING_THRESHOLD_DAYS) {
    return { freshness: 'aging', daysSinceVerification: days };
  }
  return { freshness: 'fresh', daysSinceVerification: days };
}

function appendAuditEntry(state, action, details, timestamp = new Date().toISOString()) {
  const sanitizedDetails = scanSensitiveConsultationInput(cleanText(details, 300)).redactedText;
  const entry = {
    id: `aud-${state.auditHistory.length + 1}-${timestamp.replace(/[^0-9]/g, '').slice(0, 12)}`,
    action,
    details: sanitizedDetails,
    timestamp,
  };
  return {
    ...state,
    auditHistory: [entry, ...state.auditHistory].slice(0, 200),
  };
}

export function evaluateSourceFreshnessAndConflicts(jurisdiction, citations = [], asOfDate = new Date()) {
  const staleSources = [];
  const unknownSources = [];
  const enrichedSources = (jurisdiction.officialSources || []).map((src) => {
    const { freshness, daysSinceVerification } = evaluateSourceFreshness(src.verificationDate, asOfDate);
    const officialUrlValid = isOfficialGovUrl(src.url);
    if (freshness === 'stale') staleSources.push(src);
    if (freshness === 'unknown' || !src.publicationDate || !src.effectiveDate) unknownSources.push(src);
    return {
      ...src,
      freshness,
      daysSinceVerification,
      officialUrlValid,
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
    };
  });

  const enrichedCitations = citations.map((cit) => {
    const { freshness, daysSinceVerification } = evaluateSourceFreshness(cit.verificationDate, asOfDate);
    return {
      ...cit,
      freshness,
      daysSinceVerification,
      officialUrlValid: isOfficialGovUrl(cit.officialUrl),
      isIncomplete:
        cit.status === 'incomplete' ||
        cit.pageNumber === null ||
        !cit.clauseRef ||
        !cit.publicationDate,
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
    };
  });

  const conflicts = [];
  if (jurisdiction.effectivePeriod?.status === 'conflicting') {
    conflicts.push({
      id: `conflict-${jurisdiction.jurisdictionCode}`,
      summary: 'Conflicting notice and corrigendum dates detected. Confirm active deadline with the issuing authority before relying on it.',
      sources: enrichedSources.map((s) => s.id),
    });
  }
  for (const cit of enrichedCitations) {
    if (cit.status === 'conflicting') {
      conflicts.push({
        id: `conflict-${cit.citationId}`,
        summary: cit.excerpt,
        citationId: cit.citationId,
      });
    }
  }

  const unavailableFields = [];
  const ep = jurisdiction.effectivePeriod || {};
  if (!ep.hearingDate) unavailableFields.push('hearingDate');
  if (!ep.commentDeadline) unavailableFields.push('commentDeadline');
  if (ep.noticeWindowDays === null || ep.noticeWindowDays === undefined) unavailableFields.push('noticeWindowDays');
  if (!jurisdiction.eligibilityNote) unavailableFields.push('eligibilityNote');
  if (jurisdiction.compensationRuleSummary === null) unavailableFields.push('compensationRuleSummary');

  const authoritativeDeadlineStatus =
    conflicts.length > 0
      ? 'conflicting'
      : ep.commentDeadline && ep.status === 'active'
        ? 'verified'
        : 'unavailable';

  return {
    enrichedSources,
    enrichedCitations,
    staleSources,
    unknownSources,
    conflicts,
    unavailableFields,
    authoritativeDeadlineStatus,
  };
}

export function lookupConsultationContext({
  jurisdictionCode,
  serviceCategory = 'all',
  impactDomain = 'all',
  query = '',
  asOfDate = new Date(),
  lowBandwidthMode = false,
} = {}) {
  const queryCheck = scanSensitiveConsultationInput(query);
  if (queryCheck.blocked) {
    return {
      ok: false,
      errorCode: 'SENSITIVE_QUERY_BLOCKED',
      errorMessage: 'Search query blocked because it contains sensitive personal data or credentials.',
      findings: queryCheck.findings,
    };
  }

  const normalizedCode = cleanText(jurisdictionCode, 80);
  if (!normalizedCode) {
    return {
      ok: false,
      errorCode: 'JURISDICTION_REQUIRED',
      errorMessage: 'Select a jurisdiction to view official EIA notices, citations, and deadlines.',
    };
  }

  const jurisdiction = CONSULTATION_JURISDICTIONS.find(
    (j) => j.jurisdictionCode === normalizedCode
  );
  if (!jurisdiction) {
    return {
      ok: false,
      errorCode: 'JURISDICTION_NOT_FOUND',
      errorMessage: `No consultation jurisdiction found for '${normalizedCode}'.`,
    };
  }

  const q = cleanText(query, 120).toLowerCase();
  const baseCitations = EIA_DOCUMENT_CITATIONS.filter((c) => {
    if (c.jurisdictionCode !== jurisdiction.jurisdictionCode) return false;
    if (impactDomain !== 'all' && c.impactDomain !== impactDomain) return false;
    if (q) {
      const hay = `${c.docTitle} ${c.clauseRef || ''} ${c.excerpt}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const categoryMatches =
    serviceCategory === 'all' || jurisdiction.serviceCategory === serviceCategory;

  const verificationSummary = evaluateSourceFreshnessAndConflicts(
    jurisdiction,
    baseCitations,
    asOfDate
  );

  return {
    ok: true,
    lowBandwidthMode: Boolean(lowBandwidthMode),
    jurisdiction: {
      ...jurisdiction,
      categoryMatchesFilter: categoryMatches,
    },
    authority: jurisdiction.authority,
    geography: jurisdiction.geography,
    serviceCategory: jurisdiction.serviceCategory,
    effectivePeriod: jurisdiction.effectivePeriod,
    officialSources: verificationSummary.enrichedSources,
    citations: verificationSummary.enrichedCitations,
    staleSources: verificationSummary.staleSources,
    unknownSources: verificationSummary.unknownSources,
    conflicts: verificationSummary.conflicts,
    unavailableFields: verificationSummary.unavailableFields,
    authoritativeDeadlineStatus: verificationSummary.authoritativeDeadlineStatus,
    // Explicit non-inference guarantees
    inferredLegalOutcome: null,
    inferredEligibility: null,
    inferredCompensationAmount: null,
  };
}

export function detectDuplicateObservation(candidate, existingObservations = []) {
  const targetJurisdiction = candidate.jurisdictionCode;
  const targetDomain = candidate.impactDomain;
  const targetText = `${candidate.observationTitle || ''} ${candidate.observationSummary || ''}`;

  for (const existing of existingObservations) {
    if (existing.jurisdictionCode !== targetJurisdiction) continue;
    if (existing.impactDomain !== targetDomain) continue;
    const existingText = `${existing.observationTitle || ''} ${existing.observationSummary || ''}`;
    const similarity = jaccardSimilarity(targetText, existingText);
    const sameCitationAndDate =
      Boolean(candidate.citationId) &&
      candidate.citationId === existing.citationId &&
      candidate.observedDate === existing.observedDate;
    if (similarity >= 0.72 || sameCitationAndDate) {
      return {
        isDuplicate: true,
        duplicateOfId: existing.id,
        similarity: Number(similarity.toFixed(2)),
      };
    }
  }
  return { isDuplicate: false, duplicateOfId: null, similarity: 0 };
}

export function submitCommunityObservation(payload = {}, customStorage) {
  const jurisdictionCode = cleanText(payload.jurisdictionCode, 80);
  const impactDomain = cleanText(payload.impactDomain, 40);
  const citationId = cleanText(payload.citationId, 80) || null;
  const observationTitle = cleanText(payload.observationTitle, 140);
  const observationSummary = cleanText(payload.observationSummary, 800);
  const observedDate = cleanText(payload.observedDate, 20);
  const locationHint = cleanText(payload.locationHint, 160);
  const shareWithModeration = Boolean(payload.shareWithModeration);

  const jurisdiction = CONSULTATION_JURISDICTIONS.find((j) => j.jurisdictionCode === jurisdictionCode);
  if (!jurisdiction) {
    return {
      ok: false,
      errorCode: 'JURISDICTION_NOT_FOUND',
      errorMessage: 'Cannot record observation for an unknown jurisdiction.',
    };
  }

  if (!IMPACT_DOMAINS.some((d) => d.id === impactDomain)) {
    return {
      ok: false,
      errorCode: 'INVALID_IMPACT_DOMAIN',
      errorMessage: 'Impact domain must be one of water, air, biodiversity, or livelihood.',
    };
  }

  if (!observationTitle || !observationSummary || !isIsoDate(observedDate)) {
    return {
      ok: false,
      errorCode: 'INCOMPLETE_OBSERVATION',
      errorMessage: 'Title, observation summary, and a valid ISO date (YYYY-MM-DD) are required.',
    };
  }

  const sensitiveFindings = validateFieldsNoSensitiveData({
    observationTitle,
    observationSummary,
    locationHint,
  });
  if (sensitiveFindings.length > 0) {
    const state = readConsultationState(customStorage);
    const updated = appendAuditEntry(
      state,
      'SENSITIVE_OBSERVATION_BLOCKED',
      `Blocked observation submission containing ${sensitiveFindings.map((f) => f.code).join(', ')}.`
    );
    writeConsultationState(updated, customStorage);
    return {
      ok: false,
      errorCode: 'SENSITIVE_DATA_BLOCKED',
      errorMessage: 'Do not enter passwords, OTPs, Aadhaar/PAN, bank numbers, phone numbers, or email addresses.',
      findings: sensitiveFindings,
    };
  }

  const currentState = readConsultationState(customStorage);
  const dupCheck = detectDuplicateObservation(
    { jurisdictionCode, impactDomain, citationId, observationTitle, observationSummary, observedDate },
    currentState.observations
  );
  if (dupCheck.isDuplicate) {
    const updated = appendAuditEntry(
      currentState,
      'DUPLICATE_OBSERVATION_FLAGGED',
      `Blocked duplicate ${impactDomain} observation matching ${dupCheck.duplicateOfId}.`
    );
    writeConsultationState(updated, customStorage);
    return {
      ok: false,
      errorCode: 'DUPLICATE_OBSERVATION_DETECTED',
      errorMessage: `This observation closely matches existing entry ${dupCheck.duplicateOfId}.`,
      duplicateOfId: dupCheck.duplicateOfId,
      similarity: dupCheck.similarity,
    };
  }

  const nowIso = new Date().toISOString();
  const observation = {
    id: `obs-${currentState.observations.length + 1}-${Date.now()}`,
    jurisdictionCode,
    impactDomain,
    citationId,
    observationTitle,
    observationSummary,
    observedDate,
    locationHint: locationHint || 'Not specified',
    dataOrigin: DATA_ORIGINS.COMMUNITY_OBSERVATION,
    visibility: shareWithModeration ? VISIBILITY_LEVELS.PENDING_MODERATION : VISIBILITY_LEVELS.PRIVATE,
    moderationStatus: shareWithModeration ? REVIEW_QUEUE_STATUSES.PENDING_REVIEW : 'not_submitted',
    createdAt: nowIso,
  };

  let nextState = {
    ...currentState,
    observations: [observation, ...currentState.observations],
  };

  if (shareWithModeration) {
    const reviewItem = {
      id: `rev-obs-${observation.id}`,
      targetType: 'community_observation',
      observationId: observation.id,
      jurisdictionCode,
      impactDomain,
      summary: `${observationTitle}: ${observationSummary.slice(0, 140)}`,
      submittedByRole: cleanText(payload.submittedByRole, 60) || 'affected_resident',
      officialSourceUrl: null,
      dataOrigin: DATA_ORIGINS.COMMUNITY_OBSERVATION,
      status: REVIEW_QUEUE_STATUSES.PENDING_REVIEW,
      createdAt: nowIso,
    };
    nextState = {
      ...nextState,
      submittedReviewItems: [reviewItem, ...nextState.submittedReviewItems],
    };
  }

  nextState = appendAuditEntry(
    nextState,
    shareWithModeration ? 'OBSERVATION_SUBMITTED_FOR_MODERATION' : 'PRIVATE_OBSERVATION_SAVED',
    `Saved ${impactDomain} observation (${observation.visibility}) for ${jurisdictionCode}.`,
    nowIso
  );

  const writeResult = writeConsultationState(nextState, customStorage);
  return {
    ok: true,
    observation,
    persistedToBrowser: writeResult.persistedToBrowser,
  };
}

export function getVisibleCommunityObservations(
  { jurisdictionCode = 'all', includePrivate = true } = {},
  customStorage
) {
  const state = readConsultationState(customStorage);
  return state.observations.filter((obs) => {
    if (jurisdictionCode !== 'all' && obs.jurisdictionCode !== jurisdictionCode) return false;
    if (!includePrivate && obs.visibility !== VISIBILITY_LEVELS.SHARED_MODERATED) return false;
    return true;
  });
}

export function buildImpactCommentDraft(payload = {}, customStorage) {
  const jurisdictionCode = cleanText(payload.jurisdictionCode, 80);
  const impactDomain = cleanText(payload.impactDomain, 40);
  const citationId = cleanText(payload.citationId, 80);
  const commentTitle = cleanText(payload.commentTitle, 160);
  const commentBody = cleanText(payload.commentBody, 1500);
  const requestedMitigation = cleanText(payload.requestedMitigation, 600);
  const linkedObservationIds = Array.isArray(payload.linkedObservationIds)
    ? payload.linkedObservationIds.map((id) => cleanText(id, 80)).filter(Boolean)
    : [];

  const jurisdiction = CONSULTATION_JURISDICTIONS.find((j) => j.jurisdictionCode === jurisdictionCode);
  if (!jurisdiction) {
    return {
      ok: false,
      errorCode: 'JURISDICTION_NOT_FOUND',
      errorMessage: 'Select a valid jurisdiction before drafting a comment.',
    };
  }

  if (!IMPACT_DOMAINS.some((d) => d.id === impactDomain)) {
    return {
      ok: false,
      errorCode: 'INVALID_IMPACT_DOMAIN',
      errorMessage: 'Impact domain must be water, air, biodiversity, or livelihood.',
    };
  }

  const citation = EIA_DOCUMENT_CITATIONS.find(
    (c) => c.citationId === citationId && c.jurisdictionCode === jurisdictionCode
  );
  if (!citation) {
    return {
      ok: false,
      errorCode: 'CITATION_REQUIRED',
      errorMessage: 'Every impact comment must link to an official EIA or hearing document citation in the selected jurisdiction.',
    };
  }

  if (!commentTitle || !commentBody) {
    return {
      ok: false,
      errorCode: 'INCOMPLETE_COMMENT_DRAFT',
      errorMessage: 'Provide both a comment heading and evidence-linked comment text.',
    };
  }

  const sensitiveFindings = validateFieldsNoSensitiveData({
    commentTitle,
    commentBody,
    requestedMitigation,
  });
  if (sensitiveFindings.length > 0) {
    const state = readConsultationState(customStorage);
    const updated = appendAuditEntry(
      state,
      'SENSITIVE_COMMENT_BLOCKED',
      `Blocked comment draft containing ${sensitiveFindings.map((f) => f.code).join(', ')}.`
    );
    writeConsultationState(updated, customStorage);
    return {
      ok: false,
      errorCode: 'SENSITIVE_DATA_BLOCKED',
      errorMessage: 'Sensitive personal data or credentials are not permitted in comment drafts.',
      findings: sensitiveFindings,
    };
  }

  const currentState = readConsultationState(customStorage);
  const linkedObservations = currentState.observations.filter(
    (obs) => obs.jurisdictionCode === jurisdictionCode && linkedObservationIds.includes(obs.id)
  );

  const citationIncompleteWarning =
    citation.pageNumber === null || !citation.clauseRef || citation.status === 'incomplete'
      ? 'Cited official document is incomplete (missing page or clause reference); request verified copy from authority.'
      : null;

  const nowIso = new Date().toISOString();
  const draft = {
    id: `cmt-${currentState.commentDrafts.length + 1}-${Date.now()}`,
    jurisdictionCode,
    authorityName: jurisdiction.authority.name,
    impactDomain,
    commentTitle,
    commentBody,
    requestedMitigation: requestedMitigation || 'Not specified',
    visibility: VISIBILITY_LEVELS.PRIVATE,
    dataOrigin: DATA_ORIGINS.COMMUNITY_OBSERVATION,
    citationSnapshot: {
      citationId: citation.citationId,
      docTitle: citation.docTitle,
      pageNumber: citation.pageNumber,
      clauseRef: citation.clauseRef,
      officialUrl: citation.officialUrl,
      publicationDate: citation.publicationDate,
      verificationDate: citation.verificationDate,
      status: citation.status,
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
    },
    citationIncompleteWarning,
    linkedObservations: linkedObservations.map((o) => ({
      id: o.id,
      title: o.observationTitle,
      observedDate: o.observedDate,
      visibility: o.visibility,
      dataOrigin: o.dataOrigin,
    })),
    responseStatus: 'draft',
    acknowledgementRef: null,
    authorityResponseSummary: null,
    legalOutcomeInferred: null,
    responseHistory: [
      { status: 'draft', recordedAt: nowIso, note: 'Evidence-linked draft created locally.' },
    ],
    createdAt: nowIso,
  };

  let nextState = {
    ...currentState,
    commentDrafts: [draft, ...currentState.commentDrafts],
  };
  nextState = appendAuditEntry(
    nextState,
    'IMPACT_COMMENT_DRAFT_CREATED',
    `Created ${impactDomain} comment draft linked to ${citation.citationId}.`,
    nowIso
  );

  const writeResult = writeConsultationState(nextState, customStorage);
  return {
    ok: true,
    draft,
    persistedToBrowser: writeResult.persistedToBrowser,
  };
}

export function getCommentDrafts(jurisdictionCode = 'all', customStorage) {
  const state = readConsultationState(customStorage);
  if (jurisdictionCode === 'all') return state.commentDrafts;
  return state.commentDrafts.filter((d) => d.jurisdictionCode === jurisdictionCode);
}

export function updateCommentResponseStatus(payload = {}, customStorage) {
  const draftId = cleanText(payload.draftId, 80);
  const nextStatus = cleanText(payload.nextStatus, 60);
  const acknowledgementRef = cleanText(payload.acknowledgementRef, 120);
  const authorityResponseSummary = cleanText(payload.authorityResponseSummary, 600);
  const responseDate = cleanText(payload.responseDate, 20);

  if (!RESPONSE_STATUSES.includes(nextStatus)) {
    return {
      ok: false,
      errorCode: 'INVALID_RESPONSE_STATUS',
      errorMessage: `Response status must be one of: ${RESPONSE_STATUSES.join(', ')}.`,
    };
  }

  const sensitiveFindings = validateFieldsNoSensitiveData({
    acknowledgementRef,
    authorityResponseSummary,
  });
  if (sensitiveFindings.length > 0) {
    return {
      ok: false,
      errorCode: 'SENSITIVE_DATA_BLOCKED',
      errorMessage: 'Response notes must not contain credentials or sensitive personal data.',
      findings: sensitiveFindings,
    };
  }

  const state = readConsultationState(customStorage);
  const idx = state.commentDrafts.findIndex((d) => d.id === draftId);
  if (idx === -1) {
    return {
      ok: false,
      errorCode: 'DRAFT_NOT_FOUND',
      errorMessage: `Comment draft '${draftId}' was not found.`,
    };
  }

  const nowIso = new Date().toISOString();
  const existing = state.commentDrafts[idx];
  const updatedDraft = {
    ...existing,
    responseStatus: nextStatus,
    acknowledgementRef: acknowledgementRef || existing.acknowledgementRef,
    authorityResponseSummary: authorityResponseSummary || existing.authorityResponseSummary,
    legalOutcomeInferred: null, // Never infer clearance/legal outcome
    responseHistory: [
      ...(existing.responseHistory || []),
      {
        status: nextStatus,
        recordedAt: isIsoDate(responseDate) ? `${responseDate}T00:00:00Z` : nowIso,
        note: authorityResponseSummary || acknowledgementRef || `Status updated to ${nextStatus}`,
      },
    ],
  };

  const nextDrafts = [...state.commentDrafts];
  nextDrafts[idx] = updatedDraft;

  let nextState = { ...state, commentDrafts: nextDrafts };
  nextState = appendAuditEntry(
    nextState,
    'COMMENT_RESPONSE_STATUS_UPDATED',
    `Updated draft ${draftId} response status to ${nextStatus}.`,
    nowIso
  );
  writeConsultationState(nextState, customStorage);
  return { ok: true, draft: updatedDraft };
}

export function addCaseMilestone(payload = {}, customStorage) {
  const jurisdictionCode = cleanText(payload.jurisdictionCode, 80);
  const title = cleanText(payload.title, 160);
  const milestoneDate = cleanText(payload.milestoneDate, 20);
  const category = cleanText(payload.category, 60) || 'hearing_preparation';
  const notes = cleanText(payload.notes, 500);

  if (!jurisdictionCode || !title || !isIsoDate(milestoneDate)) {
    return {
      ok: false,
      errorCode: 'INVALID_MILESTONE',
      errorMessage: 'Jurisdiction, milestone title, and a valid ISO date (YYYY-MM-DD) are required.',
    };
  }

  const sensitiveFindings = validateFieldsNoSensitiveData({ title, notes });
  if (sensitiveFindings.length > 0) {
    return {
      ok: false,
      errorCode: 'SENSITIVE_DATA_BLOCKED',
      errorMessage: 'Private milestones must not store passwords, OTPs, Aadhaar/PAN, phone numbers, or emails.',
      findings: sensitiveFindings,
    };
  }

  const state = readConsultationState(customStorage);
  const nowIso = new Date().toISOString();
  const milestone = {
    id: `ms-${state.milestones.length + 1}-${Date.now()}`,
    jurisdictionCode,
    title,
    milestoneDate,
    category,
    notes: notes || '',
    visibility: VISIBILITY_LEVELS.PRIVATE,
    dataOrigin: DATA_ORIGINS.COMMUNITY_OBSERVATION,
    createdAt: nowIso,
  };

  let nextState = {
    ...state,
    milestones: [milestone, ...state.milestones],
  };
  nextState = appendAuditEntry(
    nextState,
    'PRIVATE_MILESTONE_ADDED',
    `Added private milestone '${title}' (${milestoneDate}) for ${jurisdictionCode}.`,
    nowIso
  );
  const writeResult = writeConsultationState(nextState, customStorage);
  return {
    ok: true,
    milestone,
    persistedToBrowser: writeResult.persistedToBrowser,
  };
}

export function getCaseMilestones(jurisdictionCode = 'all', customStorage) {
  const state = readConsultationState(customStorage);
  const rows =
    jurisdictionCode === 'all'
      ? state.milestones
      : state.milestones.filter((m) => m.jurisdictionCode === jurisdictionCode);
  return [...rows].sort((a, b) => a.milestoneDate.localeCompare(b.milestoneDate));
}

export function removeCaseMilestone(milestoneId, customStorage) {
  const state = readConsultationState(customStorage);
  const target = state.milestones.find((m) => m.id === milestoneId);
  if (!target) {
    return { ok: false, errorCode: 'MILESTONE_NOT_FOUND' };
  }
  let nextState = {
    ...state,
    milestones: state.milestones.filter((m) => m.id !== milestoneId),
  };
  nextState = appendAuditEntry(
    nextState,
    'PRIVATE_MILESTONE_REMOVED',
    `Removed private milestone ${milestoneId}.`
  );
  writeConsultationState(nextState, customStorage);
  return { ok: true };
}

export function exportDownloadableChronology(
  {
    jurisdictionCode,
    includePrivateMilestones = true,
    includePrivateObservations = false,
  } = {},
  customStorage
) {
  const lookup = lookupConsultationContext({ jurisdictionCode });
  if (!lookup.ok) return lookup;

  const state = readConsultationState(customStorage);
  const datedEvents = [];
  const undatedEntries = [];

  for (const src of lookup.officialSources) {
    const entry = {
      sourceType: 'official_document',
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
      visibility: 'public',
      date: src.publicationDate || src.effectiveDate || null,
      title: src.title,
      detail: `Issued by ${src.issuedBy}. Verified: ${src.verificationDate || 'Unknown'}. URL: ${src.url}`,
    };
    if (entry.date) datedEvents.push(entry);
    else undatedEntries.push(entry);
  }

  if (lookup.effectivePeriod?.hearingDate) {
    datedEvents.push({
      sourceType: 'official_hearing',
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
      visibility: 'public',
      date: lookup.effectivePeriod.hearingDate,
      title: `Scheduled Public Hearing (${lookup.authority.shortName})`,
      detail: `Status: ${lookup.effectivePeriod.status}. Comment deadline: ${lookup.effectivePeriod.commentDeadline || 'Unavailable'}`,
    });
  }

  for (const obs of state.observations) {
    if (obs.jurisdictionCode !== jurisdictionCode) continue;
    const isPrivate = obs.visibility !== VISIBILITY_LEVELS.SHARED_MODERATED;
    if (isPrivate && !includePrivateObservations) continue;
    datedEvents.push({
      sourceType: 'community_observation',
      dataOrigin: obs.dataOrigin,
      visibility: obs.visibility,
      date: obs.observedDate,
      title: `${isPrivate ? '[PRIVATE] ' : ''}${obs.observationTitle}`,
      detail: `[${obs.impactDomain}] ${obs.observationSummary}`,
    });
  }

  for (const draft of state.commentDrafts) {
    if (draft.jurisdictionCode !== jurisdictionCode) continue;
    datedEvents.push({
      sourceType: 'impact_comment_draft',
      dataOrigin: draft.dataOrigin,
      visibility: draft.visibility,
      date: draft.createdAt.slice(0, 10),
      title: `[DRAFT / ${draft.responseStatus}] ${draft.commentTitle}`,
      detail: `Cites ${draft.citationSnapshot.docTitle} (p. ${draft.citationSnapshot.pageNumber ?? 'Unknown'}, ${draft.citationSnapshot.clauseRef ?? 'Clause unavailable'})`,
    });
  }

  if (includePrivateMilestones) {
    for (const ms of state.milestones) {
      if (ms.jurisdictionCode !== jurisdictionCode) continue;
      datedEvents.push({
        sourceType: 'private_case_milestone',
        dataOrigin: ms.dataOrigin,
        visibility: VISIBILITY_LEVELS.PRIVATE,
        date: ms.milestoneDate,
        title: `[PRIVATE MILESTONE] ${ms.title}`,
        detail: ms.notes || ms.category,
      });
    }
  }

  datedEvents.sort((a, b) => a.date.localeCompare(b.date));

  const lines = [
    `# Environmental Public Consultation Chronology`,
    `Jurisdiction: ${lookup.jurisdiction.jurisdictionCode} — ${lookup.jurisdiction.projectTitle}`,
    `Authority: ${lookup.authority.name}`,
    `Geography: ${lookup.geography.district}, ${lookup.geography.state}`,
    `Deadline Status: ${lookup.authoritativeDeadlineStatus} (Inferred Legal Outcome: None)`,
    ``,
    `## Chronological Timeline`,
    ...datedEvents.map(
      (ev) => `- ${ev.date} | [${ev.dataOrigin} / ${ev.visibility}] ${ev.title} — ${ev.detail}`
    ),
  ];

  if (undatedEntries.length > 0) {
    lines.push('', '## Undated / Unavailable Date Records');
    for (const u of undatedEntries) {
      lines.push(`- [Date Unknown] ${u.title} — ${u.detail}`);
    }
  }

  return {
    ok: true,
    jurisdictionCode,
    generatedAt: new Date().toISOString(),
    datedEvents,
    undatedEntries,
    markdownText: lines.join('\n'),
    jsonText: JSON.stringify(
      {
        jurisdictionCode,
        authority: lookup.authority,
        geography: lookup.geography,
        authoritativeDeadlineStatus: lookup.authoritativeDeadlineStatus,
        inferredLegalOutcome: null,
        datedEvents,
        undatedEntries,
      },
      null,
      2
    ),
  };
}

export function getHumanReviewQueue(
  { jurisdictionCode = 'all', statusFilter = 'all' } = {},
  customStorage
) {
  const state = readConsultationState(customStorage);
  const combined = [...state.submittedReviewItems, ...INITIAL_REVIEW_QUEUE];

  return combined
    .map((item) => {
      const decision = state.reviewDecisions[item.id];
      if (!decision) return item;
      return {
        ...item,
        status: decision.status,
        reviewerRole: decision.reviewerRole,
        rationale: decision.rationale,
        reviewedAt: decision.reviewedAt,
        verifiedOfficialSourceUrl: decision.officialSourceUrl || item.officialSourceUrl,
      };
    })
    .filter((item) => {
      if (jurisdictionCode !== 'all' && item.jurisdictionCode !== jurisdictionCode) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
}

export function submitHumanReviewItem(payload = {}, customStorage) {
  const targetType = cleanText(payload.targetType, 60) || 'correction';
  const jurisdictionCode = cleanText(payload.jurisdictionCode, 80);
  const impactDomain = cleanText(payload.impactDomain, 40) || 'water';
  const summary = cleanText(payload.summary, 400);
  const officialSourceUrl = cleanText(payload.officialSourceUrl, 300) || null;
  const submittedByRole = cleanText(payload.submittedByRole, 60) || 'community_volunteer';

  if (!jurisdictionCode || !summary) {
    return {
      ok: false,
      errorCode: 'INCOMPLETE_REVIEW_SUBMISSION',
      errorMessage: 'Jurisdiction and a clear summary of the correction or conflict are required.',
    };
  }

  const sensitiveFindings = validateFieldsNoSensitiveData({ summary });
  if (sensitiveFindings.length > 0) {
    return {
      ok: false,
      errorCode: 'SENSITIVE_DATA_BLOCKED',
      errorMessage: 'Review submissions cannot contain credentials or personal contact/ID numbers.',
      findings: sensitiveFindings,
    };
  }

  const state = readConsultationState(customStorage);
  const existingQueue = getHumanReviewQueue({ jurisdictionCode }, customStorage);
  const duplicate = existingQueue.find(
    (item) =>
      item.status === REVIEW_QUEUE_STATUSES.PENDING_REVIEW &&
      jaccardSimilarity(item.summary, summary) >= 0.75
  );
  if (duplicate) {
    return {
      ok: false,
      errorCode: 'DUPLICATE_REVIEW_ITEM',
      errorMessage: `A similar item (${duplicate.id}) is already awaiting human review.`,
      duplicateOfId: duplicate.id,
    };
  }

  const nowIso = new Date().toISOString();
  const reviewItem = {
    id: `rev-user-${state.submittedReviewItems.length + 1}-${Date.now()}`,
    targetType,
    jurisdictionCode,
    impactDomain,
    summary,
    submittedByRole,
    officialSourceUrl,
    dataOrigin: DATA_ORIGINS.COMMUNITY_OBSERVATION,
    status: REVIEW_QUEUE_STATUSES.PENDING_REVIEW,
    createdAt: nowIso,
  };

  let nextState = {
    ...state,
    submittedReviewItems: [reviewItem, ...state.submittedReviewItems],
  };
  nextState = appendAuditEntry(
    nextState,
    'REVIEW_ITEM_QUEUED',
    `Queued ${targetType} item for ${jurisdictionCode}.`,
    nowIso
  );
  writeConsultationState(nextState, customStorage);
  return { ok: true, reviewItem };
}

export function processHumanReviewDecision(
  { itemId, decision, reviewerRole, rationale, officialSourceUrl = '' } = {},
  customStorage
) {
  if (!AUTHORIZED_REVIEWER_ROLES.includes(reviewerRole)) {
    return {
      ok: false,
      errorCode: 'UNAUTHORIZED_REVIEWER_ROLE',
      errorMessage: 'Only an authorized moderator, admin, or legal reviewer can resolve queue items.',
    };
  }

  const validDecisions = [
    REVIEW_QUEUE_STATUSES.APPROVED,
    REVIEW_QUEUE_STATUSES.REJECTED,
    REVIEW_QUEUE_STATUSES.NEEDS_OFFICIAL_SOURCE,
  ];
  if (!validDecisions.includes(decision)) {
    return {
      ok: false,
      errorCode: 'INVALID_REVIEW_DECISION',
      errorMessage: 'Invalid review decision.',
    };
  }

  const cleanRationale = cleanText(rationale, 400);
  if (!cleanRationale) {
    return {
      ok: false,
      errorCode: 'RATIONALE_REQUIRED',
      errorMessage: 'Provide a clear review rationale before recording a decision.',
    };
  }

  const sensitiveFindings = validateFieldsNoSensitiveData({ rationale: cleanRationale });
  if (sensitiveFindings.length > 0) {
    return {
      ok: false,
      errorCode: 'SENSITIVE_DATA_BLOCKED',
      errorMessage: 'Review rationale cannot contain credentials or personal data.',
      findings: sensitiveFindings,
    };
  }

  const queue = getHumanReviewQueue({}, customStorage);
  const target = queue.find((item) => item.id === itemId);
  if (!target) {
    return {
      ok: false,
      errorCode: 'REVIEW_ITEM_NOT_FOUND',
      errorMessage: `Review queue item '${itemId}' not found.`,
    };
  }

  const sourceUrl = cleanText(officialSourceUrl, 300) || target.officialSourceUrl || '';
  const requiresOfficialSource =
    decision === REVIEW_QUEUE_STATUSES.APPROVED &&
    ['correction', 'source_conflict', 'outdated_entry', 'incomplete_record'].includes(target.targetType);

  if (requiresOfficialSource && !isOfficialGovUrl(sourceUrl)) {
    return {
      ok: false,
      errorCode: 'OFFICIAL_SOURCE_URL_REQUIRED',
      errorMessage: 'Approving official record corrections or conflict resolutions requires an HTTPS .gov.in or .nic.in source URL.',
    };
  }

  const state = readConsultationState(customStorage);
  const nowIso = new Date().toISOString();

  let updatedObservations = state.observations;
  if (target.observationId) {
    updatedObservations = state.observations.map((obs) => {
      if (obs.id !== target.observationId) return obs;
      return {
        ...obs,
        visibility:
          decision === REVIEW_QUEUE_STATUSES.APPROVED
            ? VISIBILITY_LEVELS.SHARED_MODERATED
            : VISIBILITY_LEVELS.PRIVATE,
        moderationStatus: decision,
      };
    });
  }

  let nextState = {
    ...state,
    observations: updatedObservations,
    reviewDecisions: {
      ...state.reviewDecisions,
      [itemId]: {
        status: decision,
        reviewerRole,
        rationale: cleanRationale,
        officialSourceUrl: sourceUrl || null,
        reviewedAt: nowIso,
      },
    },
  };

  nextState = appendAuditEntry(
    nextState,
    `REVIEW_${decision.toUpperCase()}`,
    `Item ${itemId} marked ${decision} by ${reviewerRole}: ${cleanRationale}`,
    nowIso
  );

  writeConsultationState(nextState, customStorage);
  return {
    ok: true,
    itemId,
    decision,
    reviewedAt: nowIso,
  };
}

export function setConsultationStorageConsent(granted, customStorage) {
  const state = readConsultationState(customStorage);
  let nextState = {
    ...state,
    consentGranted: Boolean(granted),
  };
  nextState = appendAuditEntry(
    nextState,
    granted ? 'STORAGE_CONSENT_GRANTED' : 'STORAGE_CONSENT_REVOKED',
    granted
      ? 'User granted consent for local non-PII consultation drafts and milestones.'
      : 'User revoked local storage consent; drafts stay in-memory only.'
  );
  return writeConsultationState(nextState, customStorage);
}

export function getAuditHistory(customStorage) {
  return readConsultationState(customStorage).auditHistory;
}

export function getConsultationCopy(languageCode = 'en') {
  return CONSULTATION_MESSAGES[languageCode] || CONSULTATION_MESSAGES.en;
}

export function getPlainLanguageSteps() {
  return PLAIN_LANGUAGE_STEPS;
}

export function searchGlossary(query = '') {
  const q = cleanText(query, 80).toLowerCase();
  if (!q) return CONSULTATION_GLOSSARY;
  return CONSULTATION_GLOSSARY.filter((item) => {
    const translationsText = Object.values(item.translations || {}).join(' ');
    return `${item.term} ${item.plainMeaning} ${translationsText}`.toLowerCase().includes(q);
  });
}

export function getRoleChecklist(roleId = 'affected_resident') {
  const validRole = PARTICIPANT_ROLES.some((r) => r.id === roleId) ? roleId : 'affected_resident';
  return ROLE_CHECKLISTS[validRole] || [];
}

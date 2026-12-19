/**
 * Land Mutation Delay and Revenue Record Correction Case Planner Service (#3808)
 *
 * Implements:
 * - Case classification: Uncontested Mutation vs Contested Mutation vs Map Correction vs Title Dispute
 * - Strict 3-tier separation: Central rules, State rules, and Local procedures
 * - Non-inference & dated official-source guardrails (no eligibility, deadline, fee, or amount
 *   is surfaced without a dated, verified, non-conflicting official source)
 * - Source-expiry warnings, changed/superseded rule alerts, stale/broken link detection,
 *   conflict detection, and missing-state-rule handling
 * - Document checklist builder, office/appeal routing, and notice/hearing/appeal timeline
 * - Printable / downloadable Markdown & JSON case summaries
 * - Manual tracker (application refs, notices, responses, appeal milestones, private notes)
 * - Human correction/review queue with duplicate detection, role gating, and audit history
 * - Strict zero-credential & zero-sensitive-PII enforcement (rejects OTP, password, Aadhaar, PAN, etc.)
 */

import {
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  CASE_CLASSIFICATION,
  EFFECTIVE_LIFECYCLE_STATUS,
  EXPIRING_SOON_DAYS,
  LINK_HEALTH_STATUS,
  MILESTONE_TYPES,
  MUTATION_PATHWAYS,
  PATHWAY_CHECKLISTS,
  PRIVACY_GUARDRAIL_NOTICE,
  REVIEW_QUEUE_FIXTURES,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  RULE_FIXTURES,
  RULE_SCOPE_TIER,
  SCHEMA_VERSION,
  STALE_VERIFICATION_DAYS,
  VERIFICATION_STATUS,
} from '../data/landMutationCaseData.js';

export { SCHEMA_VERSION };

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'reviewer',
  'moderator',
  'archivist',
  'admin',
]);

const DEFAULT_REFERENCE_DATE = '2026-12-19';

const PROHIBITED_PII_PATTERNS = [
  { code: 'OTP_OR_PIN', regex: /\b(?:otp|one[\s_-]*time[\s_-]*password|pin[\s_-]*code)\b(?:\s*(?:is|was|:|=|-))?\s*\d{4,8}\b/i },
  { code: 'PASSWORD_OR_SECRET', regex: /\b(?:password|passcode|secret[\s_-]*key|portal[\s_-]*pin)\b(?:\s*(?:is|:|=|-))\s*\S+/i },
  { code: 'JWT_OR_BEARER', regex: /(?:bearer\s+[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+|eyJ[A-Za-z0-9\-_=]{8,}\.[A-Za-z0-9\-_=]+)/i },
  { code: 'AADHAAR', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { code: 'PASSPORT', regex: /\b[A-PR-WYa-pr-wy][1-9]\d{6}\b/ },
  { code: 'VOTER_ID', regex: /\b[A-Z]{3}\d{7}\b/ },
  { code: 'PHONE_NUMBER', regex: /(?:\+91[\s-]?)?[6-9]\d{9}\b/ },
  { code: 'EMAIL_ADDRESS', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'IFSC_OR_BANK', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
];

const PROHIBITED_FIELD_NAMES = new Set([
  'otp',
  'password',
  'passcode',
  'pin',
  'aadhaar',
  'aadhar',
  'pan',
  'phone',
  'mobile',
  'email',
  'ifsc',
  'bankaccount',
  'token',
]);

export function safeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function collectStringsAndKeys(value, outStrings, outKeys, depth = 0) {
  if (depth > 8 || value === null || value === undefined) return;
  if (typeof value === 'string') {
    if (value.trim()) outStrings.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectStringsAndKeys(item, outStrings, outKeys, depth + 1);
    }
    return;
  }
  if (typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      const normalizedKey = String(key).toLowerCase().replace(/[^a-z]/g, '');
      if (PROHIBITED_FIELD_NAMES.has(normalizedKey) && val !== null && val !== undefined && String(val).trim() !== '') {
        outKeys.push(key);
      }
      collectStringsAndKeys(val, outStrings, outKeys, depth + 1);
    }
  }
}

export function validateNoCredentialsOrSensitivePII(payload) {
  const strings = [];
  const forbiddenKeys = [];
  collectStringsAndKeys(payload, strings, forbiddenKeys);

  const violations = [];
  for (const key of forbiddenKeys) {
    violations.push(`PROHIBITED_FIELD:${key}`);
  }
  for (const text of strings) {
    for (const pattern of PROHIBITED_PII_PATTERNS) {
      if (pattern.regex.test(text) && !violations.includes(pattern.code)) {
        violations.push(pattern.code);
      }
    }
  }

  return {
    safe: violations.length === 0,
    violations,
  };
}

export function parseDateToUtcMs(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00Z` : trimmed;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
}

export function getVerificationAgeDays(lastVerifiedAt, referenceDate = DEFAULT_REFERENCE_DATE) {
  const verifiedMs = parseDateToUtcMs(lastVerifiedAt);
  const refMs = parseDateToUtcMs(referenceDate);
  if (verifiedMs === null || refMs === null) return null;
  return Math.floor((refMs - verifiedMs) / (24 * 60 * 60 * 1000));
}

export function detectRuleConflicts(rules = RULE_FIXTURES) {
  const conflictMap = new Map();
  for (const rule of rules) {
    const ids = new Set(Array.isArray(rule.conflictsWith) ? rule.conflictsWith : []);
    if (ids.size > 0 || rule.verificationStatus === VERIFICATION_STATUS.CONFLICTING) {
      conflictMap.set(rule.id, Array.from(ids));
    }
  }
  return conflictMap;
}

/**
 * Evaluates whether a rule has a valid, dated, current, non-conflicting official source.
 * Enforces Acceptance Criteria 1 & 2:
 * - No eligibility, deadline, fee, or amount is exposed without a dated official source.
 * - Unknown, incomplete, stale, changed, or conflicting rules are flagged for human verification.
 */
export function evaluateRuleAuthoritativeStatus(
  rule,
  { referenceDate = DEFAULT_REFERENCE_DATE, allRules = RULE_FIXTURES } = {}
) {
  if (!rule || typeof rule !== 'object') {
    return {
      ruleId: null,
      authoritativeStatus: VERIFICATION_STATUS.INCOMPLETE,
      lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN,
      canExposeMetrics: false,
      humanVerificationRequired: true,
      sourceExpiryWarning: 'MISSING_RULE',
      warningReasons: ['Missing rule record'],
      safeSourceUrl: null,
      verificationAgeDays: null,
      supersededByRule: null,
    };
  }

  const warningReasons = [];
  const safeSourceUrl = safeHttpUrl(rule.officialSource?.url);
  const effectiveDate = rule.effectivePeriod?.effectiveDate || null;
  const lastVerifiedAt = rule.effectivePeriod?.lastVerifiedAt || null;
  const expiresAt = rule.effectivePeriod?.expiresAt || null;
  const linkHealth = rule.officialSource?.linkHealth || LINK_HEALTH_STATUS.UNKNOWN;
  const verificationAgeDays = getVerificationAgeDays(lastVerifiedAt, referenceDate);

  const refMs = parseDateToUtcMs(referenceDate);
  const expiresMs = parseDateToUtcMs(expiresAt);
  const effectiveMs = parseDateToUtcMs(effectiveDate);

  const isExpired = expiresMs !== null && refMs !== null && refMs > expiresMs;
  const isFutureEffective = effectiveMs !== null && refMs !== null && effectiveMs > refMs;
  const isStaleVerification =
    verificationAgeDays === null || verificationAgeDays > STALE_VERIFICATION_DAYS;
  const isExpiringSoon =
    !isStaleVerification &&
    verificationAgeDays !== null &&
    verificationAgeDays >= EXPIRING_SOON_DAYS;
  const isStaleOrBrokenLink =
    !safeSourceUrl ||
    linkHealth === LINK_HEALTH_STATUS.STALE_LINK ||
    linkHealth === LINK_HEALTH_STATUS.UNREACHABLE ||
    linkHealth === LINK_HEALTH_STATUS.UNKNOWN;

  const isChangedSuperseded =
    rule.lifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.CHANGED_SUPERSEDED ||
    Boolean(rule.effectivePeriod?.supersededBy);

  const conflictMap = detectRuleConflicts(allRules);
  const hasConflict =
    rule.verificationStatus === VERIFICATION_STATUS.CONFLICTING ||
    (conflictMap.get(rule.id)?.length || 0) > 0;

  if (!safeSourceUrl) warningReasons.push('Missing or invalid official source URL');
  if (!effectiveDate) warningReasons.push('Missing effective date');
  if (!lastVerifiedAt) warningReasons.push('Missing last-verified date');
  if (linkHealth === LINK_HEALTH_STATUS.STALE_LINK || linkHealth === LINK_HEALTH_STATUS.UNREACHABLE) {
    warningReasons.push(`Official source link status is ${linkHealth}`);
  }
  if (isExpired) warningReasons.push(`Source validity expired on ${expiresAt}`);
  if (isStaleVerification && lastVerifiedAt) {
    warningReasons.push(`Verification age (${verificationAgeDays} days) exceeds ${STALE_VERIFICATION_DAYS}-day freshness window`);
  }
  if (isExpiringSoon) {
    warningReasons.push(`Source approaching ${STALE_VERIFICATION_DAYS}-day re-verification deadline (${verificationAgeDays} days old)`);
  }
  if (isChangedSuperseded) {
    warningReasons.push(
      rule.effectivePeriod?.supersededBy
        ? `Rule changed/superseded by ${rule.effectivePeriod.supersededBy}`
        : 'Rule marked as changed/superseded'
    );
  }
  if (hasConflict) warningReasons.push('Conflicting official or local rule citations detected');
  if (rule.verificationStatus === VERIFICATION_STATUS.INCOMPLETE) {
    warningReasons.push('Incomplete official citation or fee/deadline metadata');
  }
  if (rule.verificationStatus === VERIFICATION_STATUS.UNVERIFIED) {
    warningReasons.push('Rule has not yet passed human verification');
  }
  if (isFutureEffective) {
    warningReasons.push(`Rule is future-effective starting ${effectiveDate}`);
  }

  let authoritativeStatus = rule.verificationStatus || VERIFICATION_STATUS.UNVERIFIED;
  if (hasConflict) {
    authoritativeStatus = VERIFICATION_STATUS.CONFLICTING;
  } else if (!safeSourceUrl || !effectiveDate || !lastVerifiedAt || rule.verificationStatus === VERIFICATION_STATUS.INCOMPLETE) {
    authoritativeStatus = VERIFICATION_STATUS.INCOMPLETE;
  } else if (isStaleVerification || isExpired || isStaleOrBrokenLink || rule.verificationStatus === VERIFICATION_STATUS.STALE) {
    authoritativeStatus = VERIFICATION_STATUS.STALE;
  }

  let sourceExpiryWarning = 'NONE';
  if (hasConflict) sourceExpiryWarning = 'CONFLICT';
  else if (isChangedSuperseded) sourceExpiryWarning = 'CHANGED_RULE';
  else if (linkHealth === LINK_HEALTH_STATUS.STALE_LINK || linkHealth === LINK_HEALTH_STATUS.UNREACHABLE || !safeSourceUrl) {
    sourceExpiryWarning = 'STALE_LINK';
  } else if (isExpired) sourceExpiryWarning = 'EXPIRED';
  else if (isStaleVerification || rule.verificationStatus === VERIFICATION_STATUS.STALE) sourceExpiryWarning = 'STALE';
  else if (authoritativeStatus === VERIFICATION_STATUS.INCOMPLETE) sourceExpiryWarning = 'INCOMPLETE';
  else if (isExpiringSoon) sourceExpiryWarning = 'EXPIRING_SOON';

  const canExposeMetrics =
    authoritativeStatus === VERIFICATION_STATUS.VERIFIED &&
    (rule.lifecycleStatus || EFFECTIVE_LIFECYCLE_STATUS.CURRENT) === EFFECTIVE_LIFECYCLE_STATUS.CURRENT &&
    !isExpired &&
    !isFutureEffective &&
    !isStaleVerification &&
    !isStaleOrBrokenLink &&
    !isChangedSuperseded &&
    !hasConflict;

  const supersededByRule = rule.effectivePeriod?.supersededBy
    ? allRules.find((item) => item.id === rule.effectivePeriod.supersededBy) || null
    : null;

  return {
    ruleId: rule.id,
    authoritativeStatus,
    lifecycleStatus: rule.lifecycleStatus || EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN,
    canExposeMetrics,
    humanVerificationRequired: !canExposeMetrics || isExpiringSoon,
    sourceExpiryWarning,
    warningReasons,
    safeSourceUrl,
    verificationAgeDays,
    supersededByRule: supersededByRule
      ? { id: supersededByRule.id, title: supersededByRule.title }
      : null,
  };
}

/**
 * Masks unverified deadlines, fees, or appeal windows from a rule when its
 * official source is incomplete, stale, broken, changed, or conflicting.
 */
export function projectSafeRuleView(
  rule,
  { referenceDate = DEFAULT_REFERENCE_DATE, allRules = RULE_FIXTURES } = {}
) {
  const status = evaluateRuleAuthoritativeStatus(rule, { referenceDate, allRules });
  return {
    ...rule,
    evaluation: status,
    displayedTimelineDays: status.canExposeMetrics ? rule.timelineDays : null,
    displayedFeeInfo: status.canExposeMetrics
      ? rule.feeInfo
      : 'UNAVAILABLE (requires verified dated official source)',
    displayedAppealWindowDays: status.canExposeMetrics ? rule.appealWindowDays : null,
    displayedNoticesSequence: status.canExposeMetrics
      ? rule.noticesSequence || []
      : ['Unverified procedural sequence hidden — verify at official state portal or office.'],
  };
}

/**
 * Distinguishes Routine/Contested Mutation vs Map Correction vs Title Dispute.
 */
export function classifyLandCase({
  hasOwnershipOrDeedDispute = false,
  hasPendingCivilSuit = false,
  hasBoundaryOrAreaMismatch = false,
  hasObjectionOrRivalClaim = false,
  pathwayHint = 'SALE_TRANSFER',
} = {}) {
  if (hasOwnershipOrDeedDispute || hasPendingCivilSuit || pathwayHint === 'TITLE_DISPUTE_SCREENING') {
    const meta = CASE_CLASSIFICATION.TITLE_DISPUTE;
    return {
      classificationId: meta.id,
      label: meta.label,
      plainLabel: meta.plainLabel,
      competentForum: meta.competentForum,
      recommendedPathway: 'TITLE_DISPUTE_SCREENING',
      isRevenueMutationAppropriate: false,
      guidanceNote:
        'Substantive ownership, deed-validity, forged-instrument, or contested Will disputes cannot be adjudicated in summary revenue mutation proceedings. Consult civil counsel or your District Legal Services Authority (DLSA) while tracking any revenue stay.',
    };
  }

  if (hasBoundaryOrAreaMismatch || pathwayHint === 'MAP_BOUNDARY_CORRECTION') {
    const meta = CASE_CLASSIFICATION.MAP_CORRECTION;
    return {
      classificationId: meta.id,
      label: meta.label,
      plainLabel: meta.plainLabel,
      competentForum: meta.competentForum,
      recommendedPathway: 'MAP_BOUNDARY_CORRECTION',
      isRevenueMutationAppropriate: false,
      guidanceNote:
        'Boundary, shape, or survey area errors on Naksha / Bhu-Naksha / FMB require a statutory map correction or demarcation proceeding before Survey / Collectorate authorities rather than a routine name mutation.',
    };
  }

  if (hasObjectionOrRivalClaim) {
    const meta = CASE_CLASSIFICATION.CONTESTED_MUTATION;
    return {
      classificationId: meta.id,
      label: meta.label,
      plainLabel: meta.plainLabel,
      competentForum: meta.competentForum,
      recommendedPathway: pathwayHint && MUTATION_PATHWAYS[pathwayHint] ? pathwayHint : 'INHERITANCE_SUCCESSION',
      isRevenueMutationAppropriate: true,
      guidanceNote:
        'An objection or rival claim moves the case from summary/auto-mutation into a contested revenue docket. Prepare written replies, track notice & hearing dates, and preserve appeal limitation.',
    };
  }

  const meta = CASE_CLASSIFICATION.UNDISPUTED_MUTATION;
  return {
    classificationId: meta.id,
    label: meta.label,
    plainLabel: meta.plainLabel,
    competentForum: meta.competentForum,
    recommendedPathway: pathwayHint && MUTATION_PATHWAYS[pathwayHint] ? pathwayHint : 'SALE_TRANSFER',
    isRevenueMutationAppropriate: true,
    guidanceNote:
      'Proceed via the state mutation portal or Tehsil/Circle/Talathi office with your registered deed or undisputed succession documents and track the statutory proclamation notice.',
  };
}

/**
 * Queries and separates Central rules, State rules, and Local procedures for a
 * selected state, district, pathway, and reference date.
 */
export function buildLayeredCasePlan({
  state = 'Uttar Pradesh',
  district = '',
  pathway = 'SALE_TRANSFER',
  triageInput = {},
  referenceDate = DEFAULT_REFERENCE_DATE,
  includeSuperseded = false,
  rules = RULE_FIXTURES,
} = {}) {
  const classification = classifyLandCase({ ...triageInput, pathwayHint: pathway });
  const effectivePathway = MUTATION_PATHWAYS[pathway] ? pathway : classification.recommendedPathway;

  const matchesPathway = (rule) =>
    rule.pathway === 'ALL' ||
    rule.pathway === effectivePathway ||
    rule.caseClassification === classification.classificationId;

  const projected = rules
    .filter((rule) => {
      if (!includeSuperseded && rule.lifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.CHANGED_SUPERSEDED) {
        return false;
      }
      if (rule.scopeTier === RULE_SCOPE_TIER.CENTRAL) {
        return matchesPathway(rule) || rule.id === 'central-title-vs-mutation-sc';
      }
      if (rule.scopeTier === RULE_SCOPE_TIER.STATE) {
        return rule.geography?.state === state && matchesPathway(rule);
      }
      if (rule.scopeTier === RULE_SCOPE_TIER.LOCAL) {
        if (rule.geography?.state !== state) return false;
        if (!district) return true;
        return !rule.geography?.district || rule.geography.district.toLowerCase() === district.trim().toLowerCase();
      }
      return false;
    })
    .map((rule) => projectSafeRuleView(rule, { referenceDate, allRules: rules }));

  // Also capture superseded rules matching this state/central scope so changed-rule alerts remain visible
  const changedRuleAlerts = rules
    .filter((rule) => {
      if (rule.lifecycleStatus !== EFFECTIVE_LIFECYCLE_STATUS.CHANGED_SUPERSEDED) return false;
      if (rule.scopeTier === RULE_SCOPE_TIER.CENTRAL) return matchesPathway(rule);
      if (rule.scopeTier === RULE_SCOPE_TIER.STATE) return rule.geography?.state === state;
      return false;
    })
    .map((rule) => projectSafeRuleView(rule, { referenceDate, allRules: rules }));

  const centralRules = projected.filter((r) => r.scopeTier === RULE_SCOPE_TIER.CENTRAL);
  const stateRules = projected.filter((r) => r.scopeTier === RULE_SCOPE_TIER.STATE);
  const localProcedures = projected.filter((r) => r.scopeTier === RULE_SCOPE_TIER.LOCAL);

  const missingDataFlags = [];
  if (stateRules.length === 0) {
    missingDataFlags.push({
      scope: RULE_SCOPE_TIER.STATE,
      code: 'MISSING_STATE_RULE',
      message: `No verified state-specific revenue rule fixture is currently available for ${state}. Deadlines, fees, and portal links are marked UNKNOWN for human verification.`,
    });
  }
  if (localProcedures.length === 0) {
    missingDataFlags.push({
      scope: RULE_SCOPE_TIER.LOCAL,
      code: 'MISSING_LOCAL_PROCEDURE',
      message: district
        ? `No verified district/tehsil local procedure fixture is loaded for ${district}, ${state}. Confirm local hearing days and counter steps directly at the Tehsil/Circle office.`
        : `No district selected or no district-level procedure verified for ${state}.`,
    });
  }

  const allEvaluated = [...centralRules, ...stateRules, ...localProcedures];
  const sourceExpiryWarnings = allEvaluated.filter(
    (r) =>
      r.evaluation.sourceExpiryWarning !== 'NONE' &&
      r.evaluation.sourceExpiryWarning !== 'CHANGED_RULE'
  );
  const staleLinkAlerts = allEvaluated.filter(
    (r) => r.evaluation.sourceExpiryWarning === 'STALE_LINK'
  );
  const conflicts = allEvaluated.filter(
    (r) => r.evaluation.authoritativeStatus === VERIFICATION_STATUS.CONFLICTING
  );

  // Office Routing strictly from verified & current rules
  const verifiedStateRule =
    stateRules.find((r) => r.evaluation.canExposeMetrics && r.pathway === effectivePathway) ||
    stateRules.find((r) => r.evaluation.canExposeMetrics) ||
    null;
  const verifiedLocalRule =
    localProcedures.find((r) => r.evaluation.canExposeMetrics) || null;

  const officeRouting = {
    state,
    district: district || 'Not specified',
    classificationForum: classification.competentForum,
    receivingOffice: verifiedLocalRule?.authority?.officeRole || verifiedStateRule?.authority?.officeRole || 'UNKNOWN — verify with State Revenue Department / District Collectorate',
    portalName: verifiedStateRule?.authority?.portalName || 'UNAVAILABLE — no verified state portal fixture',
    portalUrl: verifiedStateRule?.evaluation?.safeSourceUrl || null,
    firstAppellateForum: verifiedStateRule?.appealForum || 'UNKNOWN — verify statutory appellate officer under State Revenue Code',
    appealWindowDays: verifiedStateRule?.displayedAppealWindowDays ?? null,
    sourceCitation: verifiedStateRule?.officialSource?.citation || null,
    lastVerifiedAt: verifiedStateRule?.effectivePeriod?.lastVerifiedAt || null,
    routingStatus: verifiedStateRule ? 'VERIFIED_FROM_SOURCE' : 'HUMAN_VERIFICATION_REQUIRED',
  };

  // Document checklist enriched with linked rule verification status
  const rawChecklist = PATHWAY_CHECKLISTS[effectivePathway] || PATHWAY_CHECKLISTS.SALE_TRANSFER;
  const ruleById = new Map(rules.map((r) => [r.id, r]));
  const documentChecklist = rawChecklist.map((item) => {
    const linkedRule = ruleById.get(item.sourceRuleId) || null;
    const evalStatus = linkedRule
      ? evaluateRuleAuthoritativeStatus(linkedRule, { referenceDate, allRules: rules })
      : null;
    return {
      ...item,
      sourceCitation: linkedRule?.officialSource?.citation || 'UNVERIFIED',
      sourceLastVerifiedAt: linkedRule?.effectivePeriod?.lastVerifiedAt || null,
      sourceStatus: evalStatus?.authoritativeStatus || VERIFICATION_STATUS.UNVERIFIED,
    };
  });

  // Notice, Hearing & Appeal Timeline (strictly non-inferred)
  const noticeHearingAppealTimeline = {
    proclamationNoticeDays: verifiedStateRule?.displayedTimelineDays?.proclamationNoticeDays ?? null,
    uncontestedDisposalTargetDays: verifiedStateRule?.displayedTimelineDays?.uncontestedDisposalTargetDays ?? null,
    contestedDisposalTargetDays: verifiedStateRule?.displayedTimelineDays?.contestedDisposalTargetDays ?? null,
    appealWindowDays: verifiedStateRule?.displayedAppealWindowDays ?? null,
    appealForum: officeRouting.firstAppellateForum,
    noticesSequence: verifiedStateRule
      ? verifiedStateRule.displayedNoticesSequence
      : ['Timeline and notice sequence unavailable without a verified state statute source.'],
    feeGuidance: verifiedStateRule
      ? verifiedStateRule.displayedFeeInfo
      : 'UNAVAILABLE (requires verified dated official source)',
    isVerified: Boolean(verifiedStateRule),
  };

  const humanVerificationRequired =
    missingDataFlags.some((f) => f.code === 'MISSING_STATE_RULE') ||
    sourceExpiryWarnings.length > 0 ||
    staleLinkAlerts.length > 0 ||
    conflicts.length > 0 ||
    !verifiedStateRule;

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAtReference: referenceDate,
    state,
    district: district || '',
    pathway: effectivePathway,
    pathwayLabel: MUTATION_PATHWAYS[effectivePathway]?.label || effectivePathway,
    classification,
    guardrails: {
      informationalOnlyNotice: AUTHORITATIVE_GUARDRAIL_NOTICE,
      privacyNotice: PRIVACY_GUARDRAIL_NOTICE,
    },
    layeredRules: {
      centralRules,
      stateRules,
      localProcedures,
    },
    officeRouting,
    documentChecklist,
    noticeHearingAppealTimeline,
    warnings: {
      humanVerificationRequired,
      sourceExpiryWarnings,
      changedRuleAlerts,
      staleLinkAlerts,
      conflicts,
      missingDataFlags,
    },
  };
}

export function buildPrintableCaseSummary({
  casePlan,
  trackerState = {},
  caseTitle = 'Land Revenue Case Summary',
  plainLanguage = false,
  includePrivateNotes = false,
} = {}) {
  const milestones = Array.isArray(trackerState.milestones) ? trackerState.milestones : [];
  const applicationRefs = Array.isArray(trackerState.applicationRefs) ? trackerState.applicationRefs : [];
  const checklistProgress =
    trackerState.checklistProgress && typeof trackerState.checklistProgress === 'object'
      ? trackerState.checklistProgress
      : {};
  const privateNotes = includePrivateNotes && Array.isArray(trackerState.privateNotes)
    ? trackerState.privateNotes
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    caseTitle,
    plainLanguage,
    disclaimer: AUTHORITATIVE_GUARDRAIL_NOTICE,
    privacyReminder: PRIVACY_GUARDRAIL_NOTICE,
    jurisdiction: {
      state: casePlan?.state || 'Unknown',
      district: casePlan?.district || 'Not specified',
    },
    classification: casePlan?.classification || null,
    pathway: casePlan?.pathwayLabel || casePlan?.pathway || 'Unknown',
    officeRouting: casePlan?.officeRouting || null,
    timeline: casePlan?.noticeHearingAppealTimeline || null,
    checklist: (casePlan?.documentChecklist || []).map((item) => ({
      ...item,
      checked: Boolean(checklistProgress[item.id]),
    })),
    applicationRefs,
    milestones: [...milestones].sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))),
    privateNotes,
    warningsSummary: {
      humanVerificationRequired: Boolean(casePlan?.warnings?.humanVerificationRequired),
      missingDataCount: casePlan?.warnings?.missingDataFlags?.length || 0,
      staleOrExpiryCount: casePlan?.warnings?.sourceExpiryWarnings?.length || 0,
      conflictCount: casePlan?.warnings?.conflicts?.length || 0,
    },
  };
}

export function exportCaseSummaryMarkdown(summary) {
  const lines = [
    `# ${summary.caseTitle || 'Land Revenue Case Summary'}`,
    '',
    `> **Informational Guidance Only (Not Official Submission / Not Legal Advice):** ${summary.disclaimer}`,
    '',
    `- **State:** ${summary.jurisdiction?.state || 'Unknown'}`,
    `- **District:** ${summary.jurisdiction?.district || 'Not specified'}`,
    `- **Classification:** ${summary.classification?.label || 'Unknown'}`,
    `- **Pathway:** ${summary.pathway || 'Unknown'}`,
    `- **Human Verification Needed:** ${summary.warningsSummary?.humanVerificationRequired ? 'YES — check missing/stale/conflicting rules' : 'No'}`,
    '',
    '## Office Routing & Appellate Forum',
    `- **Receiving Office:** ${summary.officeRouting?.receivingOffice || 'UNKNOWN'}`,
    `- **Official Portal:** ${summary.officeRouting?.portalName || 'UNAVAILABLE'}${summary.officeRouting?.portalUrl ? ` (${summary.officeRouting.portalUrl})` : ''}`,
    `- **First Appellate Forum:** ${summary.officeRouting?.firstAppellateForum || 'UNKNOWN'}`,
    `- **Appeal Window (Days):** ${summary.officeRouting?.appealWindowDays ?? 'UNKNOWN (requires dated verified source)'}`,
    '',
    '## Document Checklist',
  ];

  for (const item of summary.checklist || []) {
    lines.push(
      `- [${item.checked ? 'x' : ' '}] ${item.title} (${item.scopeTier}; source status: ${item.sourceStatus})`
    );
  }

  lines.push('', '## Application References');
  if (!summary.applicationRefs?.length) {
    lines.push('- None logged');
  } else {
    for (const ref of summary.applicationRefs) {
      lines.push(`- **${ref.refNumber}** | Portal/Office: ${ref.officeOrPortal} | Filed: ${ref.filedDate || 'N/A'} | Status: ${ref.status || 'Logged'}`);
    }
  }

  lines.push('', '## Notices, Responses & Appeal Milestones');
  if (!summary.milestones?.length) {
    lines.push('- None logged');
  } else {
    for (const m of summary.milestones) {
      lines.push(`- **${m.date || 'Undated'}** [${m.type}] ${m.title}${m.dueDate ? ` (Due: ${m.dueDate})` : ''} — ${m.summary || ''}`);
    }
  }

  if (summary.privateNotes?.length) {
    lines.push('', '## Private Local Notes (User Included)');
    for (const note of summary.privateNotes) {
      lines.push(`- (${note.createdAt}) ${note.text}`);
    }
  }

  return lines.join('\n');
}

export function exportCaseSummaryJson(summary) {
  return JSON.stringify(summary, null, 2);
}

export function detectDuplicateReviewItem(candidate, existingItems = []) {
  const targetId = String(candidate?.targetRuleId || '').trim().toLowerCase();
  const state = String(candidate?.state || '').trim().toLowerCase();
  const type = String(candidate?.type || '').trim();
  const summaryNorm = String(candidate?.summary || '').trim().toLowerCase();

  return existingItems.find(
    (item) =>
      (item.status === REVIEW_QUEUE_STATUS.PENDING_REVIEW ||
        item.status === REVIEW_QUEUE_STATUS.UNDER_REVIEW) &&
      String(item.type) === type &&
      String(item.targetRuleId || '').trim().toLowerCase() === targetId &&
      String(item.state || '').trim().toLowerCase() === state &&
      String(item.summary || '').trim().toLowerCase() === summaryNorm
  ) || null;
}

export class LandMutationCaseStore {
  constructor({
    initialRules = RULE_FIXTURES,
    initialReviewQueue = REVIEW_QUEUE_FIXTURES,
  } = {}) {
    this.rules = initialRules.map((r) => ({ ...r }));
    this.reviewQueue = initialReviewQueue.map((q) => ({
      ...q,
      auditHistory: Array.isArray(q.auditHistory) ? [...q.auditHistory] : [],
    }));
    this.applicationRefs = [];
    this.milestones = [];
    this.privateNotes = [];
    this.checklistProgress = {};
  }

  resetUserWorkspace() {
    this.applicationRefs = [];
    this.milestones = [];
    this.privateNotes = [];
    this.checklistProgress = {};
  }

  hydrateWorkspace(saved = {}) {
    if (!saved || typeof saved !== 'object') return;
    const piiCheck = validateNoCredentialsOrSensitivePII(saved);
    if (!piiCheck.safe) {
      throw new Error(`Rejected sensitive PII or credentials: ${piiCheck.violations.join(', ')}`);
    }
    this.applicationRefs = Array.isArray(saved.applicationRefs) ? [...saved.applicationRefs] : [];
    this.milestones = Array.isArray(saved.milestones) ? [...saved.milestones] : [];
    this.privateNotes = Array.isArray(saved.privateNotes) ? [...saved.privateNotes] : [];
    this.checklistProgress =
      saved.checklistProgress && typeof saved.checklistProgress === 'object'
        ? { ...saved.checklistProgress }
        : {};
  }

  exportWorkspaceState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      applicationRefs: [...this.applicationRefs],
      milestones: [...this.milestones],
      privateNotes: [...this.privateNotes],
      checklistProgress: { ...this.checklistProgress },
    };
  }

  toggleChecklistItem(itemId, checked) {
    if (!itemId) throw new Error('Checklist item id is required.');
    this.checklistProgress = {
      ...this.checklistProgress,
      [itemId]: Boolean(checked),
    };
    return this.checklistProgress;
  }

  addApplicationRef({ refNumber, officeOrPortal, filedDate, status = 'Filed / Pending Verification' }) {
    const cleanRef = String(refNumber || '').trim();
    const cleanOffice = String(officeOrPortal || '').trim();
    if (!cleanRef || !cleanOffice) {
      throw new Error('Application reference number and office/portal name are required.');
    }
    const check = validateNoCredentialsOrSensitivePII({ refNumber: cleanRef, officeOrPortal: cleanOffice, filedDate, status });
    if (!check.safe) {
      throw new Error(`Sensitive data or credentials rejected (${check.violations.join(', ')}).`);
    }
    const record = {
      id: `app-${Date.now()}-${this.applicationRefs.length + 1}`,
      refNumber: cleanRef,
      officeOrPortal: cleanOffice,
      filedDate: filedDate || '',
      status: String(status || 'Filed').trim(),
      visibility: 'LOCAL_PRIVATE',
      createdAt: new Date().toISOString(),
    };
    this.applicationRefs = [record, ...this.applicationRefs];
    return record;
  }

  addMilestone({ type, title, date, dueDate = '', summary = '', refNumber = '' }) {
    if (!MILESTONE_TYPES.includes(type)) {
      throw new Error(`Invalid milestone type: ${type}`);
    }
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) {
      throw new Error('Milestone title is required.');
    }
    const check = validateNoCredentialsOrSensitivePII({ type, title: cleanTitle, date, dueDate, summary, refNumber });
    if (!check.safe) {
      throw new Error(`Sensitive data or credentials rejected (${check.violations.join(', ')}).`);
    }
    const milestone = {
      id: `ms-${Date.now()}-${this.milestones.length + 1}`,
      type,
      title: cleanTitle,
      date: date || '',
      dueDate: dueDate || '',
      summary: String(summary || '').trim(),
      refNumber: String(refNumber || '').trim(),
      visibility: 'LOCAL_PRIVATE',
      createdAt: new Date().toISOString(),
    };
    this.milestones = [...this.milestones, milestone];
    return milestone;
  }

  addPrivateNote(text) {
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      throw new Error('Private case note cannot be empty.');
    }
    const check = validateNoCredentialsOrSensitivePII({ text: cleanText });
    if (!check.safe) {
      throw new Error(`Sensitive data or credentials rejected (${check.violations.join(', ')}).`);
    }
    const note = {
      id: `note-${Date.now()}-${this.privateNotes.length + 1}`,
      text: cleanText,
      visibility: 'LOCAL_PRIVATE',
      createdAt: new Date().toISOString(),
    };
    this.privateNotes = [note, ...this.privateNotes];
    return note;
  }

  submitReviewItem({
    type = REVIEW_QUEUE_TYPE.CORRECTION,
    targetRuleId = '',
    state = '',
    district = '',
    summary = '',
    proposedSourceUrl = '',
    actorRole = 'citizen',
  }) {
    if (!Object.values(REVIEW_QUEUE_TYPE).includes(type)) {
      throw new Error(`Unsupported review queue type: ${type}`);
    }
    const cleanSummary = String(summary || '').trim();
    if (!cleanSummary) {
      throw new Error('Review summary is required.');
    }
    if (proposedSourceUrl && !safeHttpUrl(proposedSourceUrl)) {
      throw new Error('Proposed official source URL must be a valid http(s) URL without embedded credentials.');
    }
    const check = validateNoCredentialsOrSensitivePII({
      targetRuleId,
      state,
      district,
      summary: cleanSummary,
      proposedSourceUrl,
    });
    if (!check.safe) {
      throw new Error(`Sensitive data or credentials rejected (${check.violations.join(', ')}).`);
    }

    const duplicate = detectDuplicateReviewItem(
      { type, targetRuleId, state, summary: cleanSummary },
      this.reviewQueue
    );
    if (duplicate) {
      return { created: false, duplicateOf: duplicate.id, item: duplicate };
    }

    const now = new Date().toISOString();
    const item = {
      id: `rev-${Date.now()}-${this.reviewQueue.length + 1}`,
      type,
      status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
      targetRuleId: String(targetRuleId || '').trim(),
      state: String(state || '').trim(),
      district: String(district || '').trim(),
      summary: cleanSummary,
      proposedSourceUrl: proposedSourceUrl ? safeHttpUrl(proposedSourceUrl) : '',
      submittedByRole: actorRole,
      submittedAt: now,
      auditHistory: [
        {
          at: now,
          actorRole,
          action: 'SUBMITTED_FOR_REVIEW',
          rationale: cleanSummary,
        },
      ],
    };
    this.reviewQueue = [item, ...this.reviewQueue];
    return { created: true, duplicateOf: null, item };
  }

  resolveReviewItem({
    itemId,
    decision,
    rationale,
    actorRole = 'citizen',
    markTargetVerified = false,
    verifiedDate = DEFAULT_REFERENCE_DATE,
  }) {
    if (!ALLOWED_REVIEWER_ROLES.includes(actorRole)) {
      throw new Error(`Actor role '${actorRole}' is not authorized to resolve review queue items.`);
    }
    if (
      decision !== REVIEW_QUEUE_STATUS.RESOLVED_ACCEPTED &&
      decision !== REVIEW_QUEUE_STATUS.RESOLVED_REJECTED
    ) {
      throw new Error(`Invalid review decision: ${decision}`);
    }
    const cleanRationale = String(rationale || '').trim();
    if (!cleanRationale) {
      throw new Error('Written rationale is mandatory to resolve a human review item.');
    }
    const piiCheck = validateNoCredentialsOrSensitivePII({ rationale: cleanRationale });
    if (!piiCheck.safe) {
      throw new Error(`Sensitive data or credentials rejected (${piiCheck.violations.join(', ')}).`);
    }

    const idx = this.reviewQueue.findIndex((item) => item.id === itemId);
    if (idx === -1) {
      throw new Error(`Review queue item not found: ${itemId}`);
    }

    const now = new Date().toISOString();
    const target = this.reviewQueue[idx];
    const updated = {
      ...target,
      status: decision,
      resolvedAt: now,
      resolvedByRole: actorRole,
      resolutionRationale: cleanRationale,
      auditHistory: [
        ...target.auditHistory,
        {
          at: now,
          actorRole,
          action: decision,
          rationale: cleanRationale,
        },
      ],
    };
    this.reviewQueue = [
      ...this.reviewQueue.slice(0, idx),
      updated,
      ...this.reviewQueue.slice(idx + 1),
    ];

    if (
      decision === REVIEW_QUEUE_STATUS.RESOLVED_ACCEPTED &&
      markTargetVerified &&
      updated.targetRuleId
    ) {
      this.rules = this.rules.map((rule) =>
        rule.id === updated.targetRuleId
          ? {
              ...rule,
              verificationStatus: VERIFICATION_STATUS.VERIFIED,
              effectivePeriod: {
                ...rule.effectivePeriod,
                lastVerifiedAt: verifiedDate,
              },
              officialSource: {
                ...rule.officialSource,
                linkHealth: LINK_HEALTH_STATUS.ACTIVE,
                lastCheckedAt: verifiedDate,
              },
            }
          : rule
      );
    }

    return updated;
  }
}

export const landMutationCaseStore = new LandMutationCaseStore();

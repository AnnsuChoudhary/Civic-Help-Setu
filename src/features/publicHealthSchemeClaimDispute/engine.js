/**
 * @file engine.js
 * @description Pure deterministic logic for source freshness, central/state/
 * district/local-body jurisdiction routing, status explanation, checklist
 * progress, privacy-safe draft generation, CSV/JSON export, and correction
 * report drafting (#6934).
 */

import {
  DISPUTE_TYPES,
  ESCALATION_LADDER,
  LOCAL_BODY_CONTEXTS,
  OFFICIAL_SOURCES,
  REJECTION_STATUS_SIGNALS,
  SCHEME_TIERS,
  STATE_PROFILES,
} from './catalog.js';
import {
  escapeCsvCell,
  redactHealthDisputeNote,
  safeHttpsUrl,
  sanitizeFollowUpForStorage,
} from './privacy.js';
import {
  AGING_THRESHOLD_DAYS,
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  parseIsoDateUtc,
  RULE_VERSION,
  STALE_THRESHOLD_DAYS,
} from './schema.js';

const MS_PER_DAY = 86400000;

/**
 * Computes source freshness transparently relative to `referenceDate`.
 * Never hides missing dates, invalid URLs, conflicting flags, or future dates.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'unavailable',
      badge: 'Unavailable',
      ageDays: null,
      needsReview: true,
      hasSafeUrl: false,
      reason: 'Source metadata is missing.',
    };
  }

  const validUrl = safeHttpsUrl(source.url || '');
  const hasSafeUrl = Boolean(validUrl);

  if (source.dataStatus === 'unavailable' || (!hasSafeUrl && source.dataStatus !== 'conflicting')) {
    return {
      status: 'unavailable',
      badge: 'Unavailable Link',
      ageDays: null,
      needsReview: true,
      hasSafeUrl,
      reason: 'Official HTTPS URL is missing, offline, or replaced by a legacy non-HTTPS link.',
    };
  }

  if (source.dataStatus === 'conflicting') {
    return {
      status: 'conflicting',
      badge: 'Conflicting Guidance',
      ageDays: computeAgeDays(source.lastVerifiedDate, referenceDate),
      needsReview: true,
      hasSafeUrl,
      reason: 'Guidance conflicts between authorities; verify written order from competent body.',
    };
  }

  if (source.dataStatus === 'superseded') {
    return {
      status: 'superseded',
      badge: 'Superseded',
      ageDays: computeAgeDays(source.lastVerifiedDate, referenceDate),
      needsReview: true,
      hasSafeUrl,
      reason: 'Replaced by a newer official rule or portal circular.',
    };
  }

  const ageDays = computeAgeDays(source.lastVerifiedDate, referenceDate);
  if (ageDays === null) {
    return {
      status: 'unverified',
      badge: 'Date Missing',
      ageDays: null,
      needsReview: true,
      hasSafeUrl,
      reason: 'Last-verified date is missing or invalid; check portal directly.',
    };
  }

  if (ageDays < 0) {
    return {
      status: 'future_dated',
      badge: 'Check Date',
      ageDays,
      needsReview: true,
      hasSafeUrl,
      reason: 'Verified date is in the future relative to the selected reference date.',
    };
  }

  if (source.dataStatus === 'stale' || ageDays > STALE_THRESHOLD_DAYS) {
    return {
      status: 'stale',
      badge: `Stale (${ageDays}d old)`,
      ageDays,
      needsReview: true,
      hasSafeUrl,
      reason: `Last verified ${ageDays} days ago (exceeds ${STALE_THRESHOLD_DAYS}-day review window).`,
    };
  }

  if (ageDays > AGING_THRESHOLD_DAYS) {
    return {
      status: 'aging',
      badge: `Aging (${ageDays}d old)`,
      ageDays,
      needsReview: false,
      hasSafeUrl,
      reason: `Verified ${ageDays} days ago; re-check portal before formal escalation.`,
    };
  }

  return {
    status: 'fresh',
    badge: `Fresh (${ageDays}d old)`,
    ageDays,
    needsReview: false,
    hasSafeUrl,
    reason: `Verified within the last ${AGING_THRESHOLD_DAYS} days.`,
  };
}

function computeAgeDays(dateStr, referenceDate) {
  if (!isValidIsoDate(dateStr)) return null;
  const refMs = parseIsoDateUtc(isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE);
  const srcMs = parseIsoDateUtc(dateStr);
  if (refMs === null || srcMs === null) return null;
  return Math.floor((refMs - srcMs) / MS_PER_DAY);
}

/**
 * Resolves the jurisdiction-aware authority matrix, warnings, escalation
 * ladder, and relevant official sources with freshness attached.
 */
export function resolveDisputeRoute(input, referenceDate = DEFAULT_REFERENCE_DATE) {
  const effectiveRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const state = STATE_PROFILES.find((s) => s.id === input?.stateId) || STATE_PROFILES[STATE_PROFILES.length - 1];
  const scheme = SCHEME_TIERS.find((s) => s.id === input?.schemeTier) || SCHEME_TIERS[0];
  const dispute = DISPUTE_TYPES.find((d) => d.id === input?.disputeType) || DISPUTE_TYPES[0];
  const localCtx = LOCAL_BODY_CONTEXTS.find((l) => l.id === input?.localContext) || LOCAL_BODY_CONTEXTS[0];
  const isEmergency = Boolean(input?.isEmergency);
  const isProvider = dispute.actor === 'provider' || localCtx.id === 'provider_facility';
  const hasWrittenRejection = Boolean(input?.hasWrittenRejection);

  const warnings = [];
  if (isEmergency) {
    warnings.push({
      severity: 'critical',
      code: 'emergency_care_first',
      title: 'Medical Emergency — Seek Care First',
      message:
        'Do not delay emergency stabilization waiting for pre-authorisation or grievance replies. Call 112 (or 108 ambulance where active) or go to the nearest emergency department immediately.',
    });
  }

  if (state.convergenceStatus === 'state_only' && scheme.id === 'pmjay') {
    warnings.push({
      severity: 'conflict',
      code: 'state_only_vs_pmjay_conflict',
      title: 'Jurisdiction Conflict: State-Only Scheme vs PM-JAY',
      message: `${state.name} operates ${state.schemeLabel}. Central PM-JAY CGRMS/HEM portals may not apply unless a specific central notification covers your case. Confirm in writing with the State Health Agency.`,
    });
  }

  if (state.convergenceStatus === 'transition_verify' || state.convergenceStatus === 'state_verify') {
    warnings.push({
      severity: 'warning',
      code: 'verify_state_convergence',
      title: 'Verify Active State–Central Scheme Alignment',
      message: state.jurisdictionNote,
    });
  }

  if (dispute.id === 'portability_mismatch' && state.convergenceStatus === 'state_only') {
    warnings.push({
      severity: 'conflict',
      code: 'portability_not_automatic',
      title: 'Inter-State Portability May Not Apply',
      message: 'Standalone state-only schemes typically do not participate in central PM-JAY portability. Verify coverage with both home-state and treating-state agencies.',
    });
  }

  if (dispute.id === 'scheme_overlap_unsure' || scheme.id === 'unsure') {
    warnings.push({
      severity: 'warning',
      code: 'scheme_overlap_unresolved',
      title: 'Confirm Governing Scheme Before Escalating',
      message: 'Multiple schemes (PM-JAY, state scheme, CGHS, ECHS, ESIC, DGEHS) have different grievance portals. Ask the hospital or issuing office for the exact scheme name in writing.',
    });
  }

  if (isProvider) {
    warnings.push({
      severity: 'info',
      code: 'provider_track',
      title: 'Provider-Side Empanelment Track Selected',
      message: 'Beneficiary grievance desks (Ayushman Mitra / consumer commissions) generally do not decide hospital empanelment contracts, show-cause notices, or audit recoveries. Use HEM and SHA provider appeal channels.',
    });
  }

  if (!hasWrittenRejection && dispute.id !== 'empanelment_dispute_provider') {
    warnings.push({
      severity: 'warning',
      code: 'missing_written_record',
      title: 'Incomplete Record: Written Notice Missing',
      message: 'Without a dated written rejection, query notice, or denial screenshot, escalation committees may pause review. Request a written reason naming the rule cited.',
    });
  }

  // Primary authority decision
  let primaryAuthority = state.districtAuthority;
  let primaryLevel = 'district';
  let primaryReason = `First formal escalation for ${dispute.label.toLowerCase()} in ${state.name} is typically the District Grievance Redressal Committee (DGRC) / CMO after raising it at the hospital helpdesk.`;

  if (scheme.id === 'cghs') {
    primaryAuthority = 'CGHS Additional Director / Grievance Redressal Officer (MoHFW)';
    primaryLevel = 'central';
    primaryReason = 'CGHS is a central government employee/pensioner scheme separate from PM-JAY and state SHAs.';
  } else if (scheme.id === 'echs') {
    primaryAuthority = 'ECHS Regional Centre / Officer-in-Charge Polyclinic (Ministry of Defence)';
    primaryLevel = 'central';
    primaryReason = 'ECHS claims, referrals, and hospital empanelment follow Ministry of Defence / ECHS channels.';
  } else if (scheme.id === 'esic') {
    primaryAuthority = 'ESIC Branch/Regional Office & Grievance Redressal Officer';
    primaryLevel = 'central';
    primaryReason = 'ESIC medical benefits and tie-up hospital disputes are governed by ESIC statutory channels.';
  } else if (scheme.id === 'local_body_health') {
    primaryAuthority = state.localBodyAuthority;
    primaryLevel = 'local_body';
    primaryReason = 'Local-body health clinics and municipal health schemes route first through the municipal/panchayat health officer before state escalation.';
  } else if (isProvider) {
    primaryAuthority = `${state.stateAgency} (Empanelment Committee) & NHA HEM`;
    primaryLevel = 'state';
    primaryReason = 'Hospital empanelment, suspension, and audit disputes are reviewed by the SHA Empanelment Committee and NHA Hospital Empanelment Module (HEM).';
  } else if (dispute.id === 'portability_mismatch') {
    primaryAuthority = `${state.stateAgency} & NHA CGRMS (Inter-State Coordination)`;
    primaryLevel = 'state';
    primaryReason = 'Inter-state portability disputes require coordination between the treating-state SHA, home-state SHA, and NHA.';
  } else if (state.convergenceStatus === 'state_only') {
    primaryAuthority = `${state.stateAgency} / ${state.districtAuthority}`;
    primaryLevel = 'state';
    primaryReason = `${state.name} runs a standalone state scheme (${state.schemeLabel}); central PM-JAY grievance desks generally do not override state-only rules.`;
  }

  // Responsibility matrix (explicitly shows Central, State, District, Local Body roles)
  const jurisdictionMatrix = [
    {
      level: 'central',
      role: 'Central Level',
      body:
        scheme.id === 'cghs'
          ? 'CGHS / MoHFW & DARPG CPGRAMS'
          : scheme.id === 'echs'
            ? 'Central Organisation ECHS / MoD & CPGRAMS'
            : scheme.id === 'esic'
              ? 'ESIC Headquarters / MoLE & CPGRAMS'
              : 'National Health Authority (NHA) — PM-JAY, CGRMS, HEM & NGRC',
      responsibility:
        state.convergenceStatus === 'state_only' && scheme.id === 'pmjay'
          ? 'Limited / indirect for standalone state-only schemes; confirms central portability rules only.'
          : 'National policy, portal infrastructure (CGRMS/HEM), inter-state coordination, and top administrative escalation.',
    },
    {
      level: 'state',
      role: 'State / UT Level',
      body: state.stateAgency,
      responsibility: 'Scheme circulars, hospital empanelment/suspension orders, package adaptations, SGRC appeals, and ISA/TPA oversight.',
    },
    {
      level: 'district',
      role: 'District Level',
      body: state.districtAuthority,
      responsibility: 'First formal grievance hearing (DGRC), field verification of hospital refusal/overcharging, and referral dispute resolution.',
    },
    {
      level: 'local_body',
      role: 'Local Body / Facility Level',
      body: `${state.localBodyAuthority} & ${localCtx.label}`,
      responsibility: `${localCtx.localNote} Municipal/rural desks assist with local public clinics and referral continuity.`,
    },
  ];

  // Pick relevant official sources and attach live freshness status
  const sourceIds = new Set(state.primarySourceIds || []);
  if (scheme.id === 'cghs') sourceIds.add('src-cghs');
  if (scheme.id === 'echs') sourceIds.add('src-echs');
  if (scheme.id === 'esic') sourceIds.add('src-esic');
  if (scheme.id === 'pmjay' || scheme.id === 'unsure') {
    sourceIds.add('src-pmjay-home');
    sourceIds.add('src-pmjay-beneficiary');
    sourceIds.add('src-nha-cgrms');
    sourceIds.add('src-pmjay-hem');
  }
  if (isProvider) {
    sourceIds.add('src-pmjay-hem');
  }
  sourceIds.add('src-cpgrams');
  sourceIds.add('src-ejagriti');

  const sources = OFFICIAL_SOURCES.filter((src) => sourceIds.has(src.id)).map((src) => ({
    ...src,
    freshness: evaluateSourceFreshness(src, effectiveRefDate),
  }));

  const staleSourceCount = sources.filter((s) => s.freshness.needsReview).length;
  if (staleSourceCount > 0) {
    warnings.push({
      severity: 'warning',
      code: 'stale_or_unverified_sources',
      title: `${staleSourceCount} Linked Source(s) Need Freshness Check`,
      message: 'One or more official source records for this route are stale, missing a date, or marked for verification. Check the live official portal directly.',
    });
  }

  return {
    ruleVersion: RULE_VERSION,
    referenceDate: effectiveRefDate,
    geography: state.name,
    stateProfile: state,
    schemeTier: scheme,
    disputeType: dispute,
    localContext: localCtx,
    isProvider,
    isEmergency,
    primaryAuthority,
    primaryLevel,
    primaryReason,
    jurisdictionMatrix,
    escalationLadder: ESCALATION_LADDER,
    sources,
    warnings,
    dataKind: 'official_reference',
    notAGovernmentDecision: true,
  };
}

/**
 * Provides a plain-language explanation for a claim rejection or empanelment
 * status signal without making a legal determination or outcome guarantee.
 */
export function explainClaimStatus(signalId, { writtenOrderSeen = false, portalChecked = false } = {}) {
  const signal =
    REJECTION_STATUS_SIGNALS.find((s) => s.id === signalId) || REJECTION_STATUS_SIGNALS[0];

  const confidenceNote =
    writtenOrderSeen && portalChecked
      ? 'Higher clarity: you checked the official portal and have a written notice to quote when filing an official inquiry.'
      : !writtenOrderSeen
        ? 'Low clarity: verbal statements alone are incomplete. Request a written, dated decision or portal query screenshot.'
        : 'Partial clarity: cross-check active status on the official HTTPS portal (HEM / SHA / Beneficiary Portal) to confirm no recent update.';

  return {
    ...signal,
    confidenceNote,
    isLegalDetermination: false,
    outcomeGuarantee: false,
  };
}

/**
 * Computes checklist completion progress.
 */
export function computeChecklistProgress(items, checkedIds = []) {
  const list = Array.isArray(items) ? items : [];
  const checkedSet = new Set(Array.isArray(checkedIds) ? checkedIds : []);
  const total = list.length;
  const completed = list.filter((i) => checkedSet.has(i.id)).length;
  const requiredItems = list.filter((i) => i.required);
  const requiredRemaining = requiredItems.filter((i) => !checkedSet.has(i.id)).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, requiredTotal: requiredItems.length, requiredRemaining, percent };
}

/**
 * Generates a privacy-minimized offline grievance/representation draft for the
 * user to review and paste into an official portal. Never submits anywhere.
 */
export function buildSafeDraftText(routeResult, draftInput = {}) {
  const summaryRaw = String(draftInput.issueSummary || '');
  const districtRaw = String(draftInput.districtHint || '');
  const summary = redactHealthDisputeNote(summaryRaw, { max: 800, multiline: true });
  const district = redactHealthDisputeNote(districtRaw, { max: 80, multiline: false }) || '[District / ULB Name]';
  const incidentDate = isValidIsoDate(draftInput.incidentDate) ? draftInput.incidentDate : '[YYYY-MM-DD]';
  const hospitalRole = redactHealthDisputeNote(draftInput.hospitalRole || '', { max: 100, multiline: false }) || '[Hospital / Facility Role]';

  const lines = [
    'DRAFT FOR REVIEW — DO NOT SEND SENSITIVE DATA THROUGH UNOFFICIAL CHANNELS',
    `Prepared using Civic Help Setu (Rule Version ${routeResult?.ruleVersion || RULE_VERSION}) — Informational Aid Only`,
    '',
    `To: ${routeResult?.primaryAuthority || 'Competent Health Grievance Authority'}`,
    `Jurisdiction: ${routeResult?.geography || 'State/UT'} | ${district}`,
    `Scheme Category: ${routeResult?.schemeTier?.label || 'Public Health Scheme'}`,
    `Dispute Type: ${routeResult?.disputeType?.label || 'Claim / Empanelment Dispute'}`,
    `Facility / Local Context: ${routeResult?.localContext?.label || 'Hospital'} (${hospitalRole})`,
    `Date of Incident / Notice: ${incidentDate}`,
    '',
    'Subject: Request for written review of public health scheme claim / hospital empanelment issue',
    '',
    'Summary of Issue (keep IDs/medical scans for the official portal upload only):',
    summary || '[Briefly describe the written query/rejection, extra fee demanded, or empanelment discrepancy without sensitive IDs]',
    '',
    'Requested Clarification:',
    '1. Confirm in writing the applicable scheme rule/circular and authority handling this matter.',
    '2. Provide the official portal grievance acknowledgement number and expected review step.',
    '3. Clarify whether any missing document or referral correction is needed.',
    '',
    'Note: Attach Aadhaar/Card/Claim ID/Discharge Summary ONLY inside the official HTTPS government portal or in person at the authorised office.',
  ];

  return lines.join('\n');
}

/**
 * Filters sources directory by authority level, freshness status, dataKind, or query.
 */
export function filterSourcesDirectory(sources, criteria = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const enriched = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES).map((src) => ({
    ...src,
    freshness: src.freshness || evaluateSourceFreshness(src, referenceDate),
  }));

  return enriched.filter((src) => {
    if (criteria.level && criteria.level !== 'all' && src.level !== criteria.level) return false;
    if (criteria.dataKind && criteria.dataKind !== 'all' && src.dataKind !== criteria.dataKind) return false;
    if (criteria.freshness && criteria.freshness !== 'all') {
      if (criteria.freshness === 'needs_review') {
        if (!src.freshness.needsReview) return false;
      } else if (src.freshness.status !== criteria.freshness) {
        return false;
      }
    }
    if (criteria.query && typeof criteria.query === 'string' && criteria.query.trim()) {
      const q = criteria.query.trim().toLowerCase();
      const hay = `${src.title} ${src.authority} ${src.geography} ${src.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Exports sanitized local follow-up entries as JSON.
 */
export function exportEntriesJson(entries = []) {
  const sanitized = (Array.isArray(entries) ? entries : []).map(sanitizeFollowUpForStorage);
  return JSON.stringify(
    {
      schema: 'civic-help-setu.health-scheme-dispute.local-log',
      ruleVersion: RULE_VERSION,
      dataKind: 'local_draft_unverified',
      notice: 'Local personal tracking log only — not an official government filing.',
      exportedAt: new Date().toISOString(),
      entries: sanitized,
    },
    null,
    2
  );
}

/**
 * Exports sanitized local follow-up entries as formula-injection-safe CSV.
 */
export function exportEntriesCsv(entries = []) {
  const headers = [
    'id',
    'shortLabel',
    'stateId',
    'districtHint',
    'schemeTier',
    'disputeType',
    'localContext',
    'stage',
    'eventDate',
    'nextReviewDate',
    'writtenNoticeReceived',
    'safeNotes',
    'dataKind',
  ];
  const rows = [headers.map(escapeCsvCell).join(',')];
  for (const raw of Array.isArray(entries) ? entries : []) {
    const clean = sanitizeFollowUpForStorage(raw);
    rows.push(
      headers
        .map((key) => escapeCsvCell(clean[key]))
        .join(',')
    );
  }
  return rows.join('\n');
}

/**
 * Builds a sanitized GitHub issue markdown template for reporting broken,
 * outdated, missing, or conflicting source data — zero personal data allowed.
 */
export function buildCorrectionDraft(input = {}) {
  const description = redactHealthDisputeNote(input.description || '', { max: 900, multiline: true });
  const sourceId = redactHealthDisputeNote(input.sourceId || 'general', { max: 80, multiline: false });
  const suggestedUrl = safeHttpsUrl(input.suggestedUrl || '');
  const verifiedOn = isValidIsoDate(input.verifiedOn) ? input.verifiedOn : 'Not specified';

  return [
    '### Source Correction Report — Issue #6934 Guide',
    `- **Issue Type:** ${input.issueType || 'outdated_rule'}`,
    `- **Target Source ID:** ${sourceId}`,
    `- **Geography / Scheme:** ${redactHealthDisputeNote(input.geography || 'Not specified', { max: 120, multiline: false })}`,
    `- **Suggested Official HTTPS URL:** ${suggestedUrl || 'None / please verify'}`,
    `- **Date Checked:** ${verifiedOn}`,
    `- **Rule Version:** ${RULE_VERSION}`,
    '',
    '#### What needs updating (auto-redacted; no personal or medical data)',
    description || 'No description provided.',
    '',
    '#### Privacy Confirmation',
    '- [x] Contains no Aadhaar, ABHA, PM-JAY ID, OTP, phone, email, patient name, or medical record.',
  ].join('\n');
}

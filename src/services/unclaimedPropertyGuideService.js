/**
 * Jurisdiction-Aware Verification, Anti-Scam, Non-Inference, Case Summary,
 * and Human-Review Submission Service (#3822).
 *
 * Every relative import includes `.js` for plain Node ESM compatibility.
 */

import {
  ANTI_SCAM_RED_FLAGS,
  CATEGORY_CHECKLISTS,
  OFFICIAL_AUTHORITIES,
  PROPERTY_CATEGORIES_META,
  UNCLAIMED_PROPERTY_DATA_VERSION,
  UNCLAIMED_PROPERTY_NOTICES,
  VERIFIED_STATE_CHANNELS,
} from '../data/unclaimedPropertyData.js';
import {
  DATA_CERTAINTY_LEVELS,
  NOTICE_LIFECYCLE_STATUS,
  PROPERTY_CATEGORIES,
  RECORD_ORIGIN,
  assessRecordCompleteness,
  detectDuplicateRecords,
  detectNoticeConflicts,
  evaluateEffectiveStatus,
  evaluateSourceFreshness,
  isValidDateValue,
  resolveSupersessionChain,
} from './unclaimedPropertyModels.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const MAX_NOTE_LENGTH = 600;
export const MAX_SUBMISSION_LENGTH = 800;
export const MAX_CLAUSE_LENGTH = 600;

export const HUMAN_REVIEW_SUBMISSION_TYPES = Object.freeze([
  { id: 'correction', label: 'Official Notice / Portal Correction' },
  { id: 'source_conflict', label: 'Conflicting Deadlines, Fees, or Authorities' },
  { id: 'extracted_clause', label: 'Extracted Notice Clause Needing Human Verification' },
  { id: 'suspicious_notice', label: 'Suspicious / Suspected Scam Notice (No Credentials)' },
]);

const ALLOWED_SUBMISSION_TYPE_IDS = new Set(HUMAN_REVIEW_SUBMISSION_TYPES.map((t) => t.id));

// Zero-credential & sensitive-PII patterns
const AADHAAR_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const ACCOUNT_NUMBER_RE = /\b(?:a\/c|acct|account|folio|demat|policy)\s*(?:no\.?|number|#|:)?\s*\d{6,18}\b/i;
const IFSC_RE = /\b[A-Z]{4}0[A-Z0-9]{6}\b/i;
const CREDENTIAL_RE =
  /\b(?:otp|one[\s-]?time[\s-]?password|password|passcode|pin|cvv|mpin|tpin|netbanking\s*id|secret\s*key|bearer\s+token)\s*(?:is\b|=|:|#)\s*["']?[A-Za-z0-9._~+/=-]{3,}/i;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{6,}(?:\.[A-Za-z0-9_-]+){0,2}/;
const BASE64_DATA_RE = /data:[a-z]+\/[a-z0-9.+-]+;base64,/i;

export function cleanSafeText(value, max = MAX_NOTE_LENGTH) {
  return sanitizePlainText(value, { max, multiline: true });
}

export function containsProhibitedCredentialOrPii(text = '') {
  const value = String(text || '');
  if (!value.trim()) return { blocked: false, reason: null };

  if (CREDENTIAL_RE.test(value) || JWT_RE.test(value)) {
    return {
      blocked: true,
      reason: 'Credentials, OTPs, PINs, CVVs, passwords, and tokens are strictly prohibited.',
    };
  }
  if (AADHAAR_RE.test(value)) {
    return { blocked: true, reason: '12-digit Aadhaar numbers are prohibited.' };
  }
  if (PAN_RE.test(value)) {
    return { blocked: true, reason: 'PAN identifiers are prohibited.' };
  }
  if (ACCOUNT_NUMBER_RE.test(value) || IFSC_RE.test(value)) {
    return {
      blocked: true,
      reason: 'Bank account, folio, policy, or IFSC identifiers are prohibited here.',
    };
  }
  if (PHONE_RE.test(value) || EMAIL_RE.test(value)) {
    return {
      blocked: true,
      reason: 'Personal phone numbers and email addresses must not be entered here.',
    };
  }
  if (BASE64_DATA_RE.test(value)) {
    return { blocked: true, reason: 'Embedded file/image uploads are not accepted here.' };
  }
  return { blocked: false, reason: null };
}

export function getCategoryMeta(categoryId) {
  return (
    PROPERTY_CATEGORIES_META.find((item) => item.id === categoryId) || PROPERTY_CATEGORIES_META[0]
  );
}

/**
 * Jurisdiction-aware lookup across official fixtures with explicit tracking of:
 * - effective-date status (`asOfDate`)
 * - supersession history
 * - stale verification (>180 days)
 * - duplicate records (kept visible)
 * - conflicting notices (flagged, never auto-adjudicated)
 * - incomplete records (never inventing missing fee/deadline/status)
 * - state/district coverage gaps
 */
export function lookupOfficialNotices(
  filters = {},
  notices = UNCLAIMED_PROPERTY_NOTICES,
  referenceDate = new Date()
) {
  const category = filters.category || 'all';
  const state = filters.state && filters.state !== 'all' ? String(filters.state).trim() : 'all';
  const district = filters.district ? cleanSafeText(filters.district, 80) : '';
  const query = cleanSafeText(filters.query || '', 120).toLowerCase();
  const includeSuperseded = Boolean(filters.includeSuperseded);
  const asOfInput = filters.asOfDate && isValidDateValue(filters.asOfDate) ? filters.asOfDate : referenceDate;

  const duplicatesById = detectDuplicateRecords(notices);
  const conflictsById = detectNoticeConflicts(notices, asOfInput);

  const enriched = notices.map((record) => {
    const effective = evaluateEffectiveStatus(record, asOfInput);
    const freshness = evaluateSourceFreshness(record.provenance, referenceDate);
    const supersession = resolveSupersessionChain(record.id, notices);
    const duplicate = duplicatesById[record.id] || { isDuplicate: false, peerIds: [], warning: null };
    const conflict = conflictsById[record.id] || { hasConflict: false, peerIds: [], reason: null };
    const completeness = assessRecordCompleteness(record);

    let certainty = DATA_CERTAINTY_LEVELS.OFFICIAL_VERIFIED;
    if (conflict.hasConflict) {
      certainty = DATA_CERTAINTY_LEVELS.CONFLICTING_SOURCES;
    } else if (duplicate.isDuplicate) {
      certainty = DATA_CERTAINTY_LEVELS.DUPLICATE_RECORD;
    } else if (completeness.isIncomplete) {
      certainty = DATA_CERTAINTY_LEVELS.INCOMPLETE_UNVERIFIED;
    } else if (freshness.isStale) {
      certainty = DATA_CERTAINTY_LEVELS.STALE_NEEDS_RECHECK;
    }

    return {
      ...record,
      effective,
      freshness,
      supersession,
      duplicate,
      conflict,
      completeness,
      certainty,
      origin: RECORD_ORIGIN.OFFICIAL_SOURCE,
      displayedFee: record.officialFeeStatement || 'Not stated in verified record — confirm with official authority.',
      displayedDeadline:
        record.officialDeadlineStatement || 'Not stated in verified record — confirm with official authority.',
      displayedStatus:
        record.declaredStatusLabel || 'Status not stated in verified record — do not assume entitlement.',
    };
  });

  const filtered = enriched.filter((rec) => {
    if (category !== 'all' && rec.categoryId !== category) return false;

    if (state !== 'all') {
      if (rec.geography.level === 'national') {
        // National rules apply to deposits & financial assets across states,
        // NEVER automatically to state-governed immovable property.
        if (rec.categoryId === PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY) return false;
      } else if (String(rec.geography.state || '').toLowerCase() !== state.toLowerCase()) {
        return false;
      }
    }

    if (!includeSuperseded && rec.effective.lifecycle === NOTICE_LIFECYCLE_STATUS.SUPERSEDED) {
      return false;
    }

    if (query) {
      const haystack = [
        rec.id,
        rec.noticeNumber,
        rec.title,
        rec.plainSummary,
        rec.authority?.name,
        rec.authority?.shortName,
        rec.geography?.state,
        rec.claimChannel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  // Jurisdiction coverage evaluation
  const stateChannel =
    state !== 'all'
      ? VERIFIED_STATE_CHANNELS.find((c) => c.state.toLowerCase() === state.toLowerCase()) || null
      : null;

  const hasImmovableCoverageForState =
    state === 'all' ||
    Boolean(stateChannel) ||
    filtered.some(
      (r) =>
        r.categoryId === PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY &&
        String(r.geography.state || '').toLowerCase() === state.toLowerCase()
    );

  const isImmovableCoverageGap =
    (category === PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY || category === 'all') &&
    state !== 'all' &&
    !hasImmovableCoverageForState;

  const stateFreshness = stateChannel
    ? evaluateSourceFreshness({ verificationDate: stateChannel.lastVerified }, referenceDate)
    : null;

  const uncertaintySummary = {
    staleCount: filtered.filter((r) => r.freshness.isStale).length,
    conflictCount: filtered.filter((r) => r.conflict.hasConflict).length,
    duplicateCount: filtered.filter((r) => r.duplicate.isDuplicate).length,
    incompleteCount: filtered.filter((r) => r.completeness.isIncomplete).length,
    supersededCount: filtered.filter((r) => r.effective.lifecycle === NOTICE_LIFECYCLE_STATUS.SUPERSEDED).length,
  };

  return {
    dataVersion: UNCLAIMED_PROPERTY_DATA_VERSION,
    asOfDate:
      asOfInput instanceof Date ? asOfInput.toISOString().slice(0, 10) : String(asOfInput),
    filtersApplied: { category, state, district, query, includeSuperseded },
    records: filtered,
    stateChannel,
    stateFreshness,
    jurisdictionCoverage: {
      state,
      district: district || null,
      isImmovableCoverageGap,
      coverageStatus: isImmovableCoverageGap
        ? 'coverage_gap'
        : stateChannel?.coverageStatus || (state === 'all' ? 'national_and_seeded_states' : 'verified'),
      message: isImmovableCoverageGap
        ? `No state-verified immovable property notice rules or portal links are bundled for ${state} yet. Do NOT rely on other states' revenue rules; check the official ${state} Revenue / Registration Gazette directly.`
        : district
          ? `District-specific Collectorate schedules for "${district}" are not bundled individually; confirm local notice board dates with the ${state === 'all' ? 'relevant' : state} District Collectorate.`
          : stateChannel?.notes || 'National deposit and securities rules apply across India; immovable property rules are strictly State-specific.',
    },
    uncertaintySummary,
    nonInferenceNotice:
      'No legal conclusion, entitlement, fee, deadline, or ownership status is invented or inferred from incomplete records. Verify every claim directly with the dated official authority.',
  };
}

/**
 * Checks whether a URL host belongs to an allowlisted official authority domain
 * or Indian government domain (.gov.in / .nic.in).
 */
export function inspectClaimedUrlDomain(rawUrl = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { provided: false, validSyntax: false, isOfficialDomain: null, hostname: null, warning: null };
  }

  const safeUrl = safeHttpUrl(trimmed);
  if (!safeUrl) {
    return {
      provided: true,
      validSyntax: false,
      isOfficialDomain: false,
      hostname: null,
      warning: 'Unsafe or malformed URL (must be http/https with no embedded credentials or script protocol).',
    };
  }

  let hostname = '';
  try {
    hostname = new URL(safeUrl).hostname.toLowerCase();
  } catch {
    return {
      provided: true,
      validSyntax: false,
      isOfficialDomain: false,
      hostname: null,
      warning: 'Could not parse URL hostname.',
    };
  }

  const allowlistedDomains = Object.values(OFFICIAL_AUTHORITIES).flatMap((a) => a.allowedDomains || []);
  const matchesAllowlist = allowlistedDomains.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );
  const matchesGovSuffix = /\.(gov|nic)\.in$/i.test(hostname);

  const isOfficialDomain = matchesAllowlist || matchesGovSuffix;
  return {
    provided: true,
    validSyntax: true,
    isOfficialDomain,
    hostname,
    cleanUrl: safeUrl,
    warning: isOfficialDomain
      ? null
      : `Domain "${hostname}" is NOT an allowlisted regulator domain (.gov.in, .nic.in, rbi.org.in, iepf.gov.in, irdai.gov.in, epfindia.gov.in). Treat unsolicited claim links here with high caution.`,
  };
}

/**
 * Runs a local, zero-credential anti-scam evaluation on a notice claim/URL/message.
 */
export function evaluateAntiScamCheck(input = {}) {
  const claimedUrl = String(input.claimedUrl || '').trim();
  const claimedText = cleanSafeText(input.claimedText || '', 800);
  const asksForUpfrontFee = Boolean(input.asksForUpfrontFee);
  const asksForCredentialsOrOtp = Boolean(input.asksForCredentialsOrOtp);

  const piiCheck = containsProhibitedCredentialOrPii(claimedText);
  if (piiCheck.blocked) {
    return {
      ok: false,
      error: `${piiCheck.reason} Remove sensitive numbers/credentials before running the check.`,
      flags: [],
      riskLevel: 'blocked_sensitive_input',
    };
  }

  const urlCheck = inspectClaimedUrlDomain(claimedUrl);
  const flags = [];

  if (asksForCredentialsOrOtp) {
    flags.push({
      id: 'explicit_credential_ask',
      severity: 'critical',
      title: 'Caller/Notice Requests OTP, Password, PIN, or Remote Access',
      explanation:
        'Strong scam indicator. Never share OTPs, banking passwords, PINs, or screen access to claim unclaimed deposits or verify a property notice.',
    });
  }

  if (asksForUpfrontFee) {
    flags.push({
      id: 'explicit_upfront_fee_ask',
      severity: 'high',
      title: 'Caller/Notice Demands Upfront Release Fee, Tax, or Agent Commission',
      explanation:
        'Official RBI UDGAM, IEPFA, and IRDAI searches are free. Never transfer money via UPI/wallet to release unclaimed funds.',
    });
  }

  if (urlCheck.provided && !urlCheck.isOfficialDomain) {
    flags.push({
      id: 'unverified_or_unsafe_url',
      severity: urlCheck.validSyntax ? 'high' : 'critical',
      title: 'Claimed Link Is Outside Official Government / Regulator Domains',
      explanation: urlCheck.warning,
    });
  }

  const lowerText = claimedText.toLowerCase();
  if (lowerText) {
    for (const rule of ANTI_SCAM_RED_FLAGS) {
      if (rule.keywords.some((kw) => lowerText.includes(kw))) {
        if (!flags.some((f) => f.id === rule.id)) {
          flags.push({
            id: rule.id,
            severity: rule.severity,
            title: rule.title,
            explanation: rule.explanation,
          });
        }
      }
    }
  }

  const hasCritical = flags.some((f) => f.severity === 'critical');
  const hasHigh = flags.some((f) => f.severity === 'high');
  const riskLevel = hasCritical
    ? 'critical'
    : hasHigh || flags.length > 0
      ? 'high'
      : 'no_red_flags_detected_unverified';

  return {
    ok: true,
    riskLevel,
    urlCheck,
    flags,
    officialEscalationChannels: [OFFICIAL_AUTHORITIES.cyberHelpline, OFFICIAL_AUTHORITIES.rbi],
    uncertaintyDisclaimer:
      riskLevel === 'no_red_flags_detected_unverified'
        ? 'No automated red flags matched your description, which does NOT confirm authenticity. Always verify directly on the official authority portal or Gazette.'
        : 'High scam risk detected. Do not pay fees or share OTPs; verify independently via official portals or report to 1930 / cybercrime.gov.in / sachet.rbi.org.in.',
  };
}

/**
 * Builds a structured printable case summary strictly separating:
 * 1) Official Dated Sources & Uncertainty Flags
 * 2) User-Submitted Observations & Local Checklist Progress (Unverified)
 */
export function buildPrintableCaseSummary({
  categoryId = PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
  state = 'all',
  district = '',
  asOfDate = '',
  matchedNotices = [],
  checkedChecklistIds = [],
  userObservationNote = '',
  scamCheckResult = null,
} = {}) {
  const categoryMeta = getCategoryMeta(categoryId);
  const checklist = CATEGORY_CHECKLISTS[categoryId] || [];
  const safeNote = cleanSafeText(userObservationNote, MAX_NOTE_LENGTH);
  const piiCheck = containsProhibitedCredentialOrPii(safeNote);
  if (piiCheck.blocked) {
    return {
      ok: false,
      error: `${piiCheck.reason} Remove personal or credential details before generating a printable summary.`,
    };
  }

  const officialRecords = matchedNotices.map((n) => ({
    id: n.id,
    noticeNumber: n.noticeNumber || 'Not specified',
    title: n.title,
    authority: n.authority?.name || 'Not specified',
    sourceUrl: n.provenance?.sourceUrl || 'Unavailable',
    publicationDate: n.provenance?.publicationDate || 'Missing',
    verificationDate: n.provenance?.verificationDate || 'Missing',
    effectiveFrom: n.effectiveWindow?.effectiveFrom || 'Missing',
    effectiveTo: n.effectiveWindow?.effectiveTo || 'Open-ended / not stated',
    lifecycle: n.effective?.lifecycle || 'incomplete_record',
    certainty: n.certainty,
    displayedFee: n.displayedFee,
    displayedDeadline: n.displayedDeadline,
    warnings: [
      n.freshness?.warning,
      n.conflict?.hasConflict ? n.conflict.reason : null,
      n.duplicate?.isDuplicate ? n.duplicate.warning : null,
      n.completeness?.isIncomplete ? n.completeness.nonInferenceNotice : null,
    ].filter(Boolean),
  }));

  const completedChecklist = checklist.map((item) => ({
    id: item.id,
    label: item.label,
    checked: checkedChecklistIds.includes(item.id),
  }));

  const lines = [
    'CIVIC HELP SETU — UNCLAIMED PROPERTY & PUBLIC NOTICE VERIFICATION SUMMARY',
    `Data Version: ${UNCLAIMED_PROPERTY_DATA_VERSION}`,
    `Generated (Device Local): ${new Date().toISOString().slice(0, 10)}`,
    'DISCLAIMER: Informational civic guide only. NOT legal advice, ownership proof, or entitlement adjudication.',
    '',
    '=== SECTION 1: SCOPE ===',
    `Category: ${categoryMeta.label}`,
    `Jurisdiction Filter: State/UT=${state || 'all'}${district ? `, District=${cleanSafeText(district, 80)}` : ''}`,
    `Effective Date Checked: ${asOfDate || 'Current date'}`,
    '',
    '=== SECTION 2: OFFICIAL DATED SOURCE RECORDS ===',
    ...(officialRecords.length > 0
      ? officialRecords.flatMap((rec, idx) => [
          `[${idx + 1}] ${rec.title} (${rec.noticeNumber})`,
          `    Authority: ${rec.authority}`,
          `    Source URL: ${rec.sourceUrl}`,
          `    Published: ${rec.publicationDate} | Last Verified: ${rec.verificationDate}`,
          `    Effective: ${rec.effectiveFrom} to ${rec.effectiveTo} | Lifecycle: ${rec.lifecycle} | Certainty: ${rec.certainty}`,
          `    Fee Info: ${rec.displayedFee}`,
          `    Deadline Info: ${rec.displayedDeadline}`,
          ...(rec.warnings.length ? rec.warnings.map((w) => `    WARNING: ${w}`) : []),
        ])
      : ['No matching official records were selected/returned (coverage gap or filter mismatch).']),
    '',
    '=== SECTION 3: USER-SUBMITTED OBSERVATIONS & CHECKLIST (UNVERIFIED) ===',
    `Checklist Progress: ${completedChecklist.filter((c) => c.checked).length}/${completedChecklist.length} items checked`,
    ...completedChecklist.map((c) => `  [${c.checked ? 'x' : ' '}] ${c.label}`),
    `User Observation Note (Unverified): ${safeNote || '(None recorded)'}`,
    scamCheckResult?.ok
      ? `Local Anti-Scam Check Risk Level: ${scamCheckResult.riskLevel} (${scamCheckResult.flags?.length || 0} flag(s))`
      : 'Local Anti-Scam Check: Not run',
  ];

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    officialSection: {
      origin: RECORD_ORIGIN.OFFICIAL_SOURCE,
      records: officialRecords,
    },
    userObservationSection: {
      origin: RECORD_ORIGIN.USER_OBSERVATION,
      uncertaintyLabel: 'Unverified user-submitted notes and local checklist — never treated as official proof.',
      completedChecklist,
      userObservationNote: safeNote,
      scamCheckRiskLevel: scamCheckResult?.ok ? scamCheckResult.riskLevel : null,
    },
    plainTextReport: lines.join('\n'),
  };
}

/**
 * Validates human-review submissions (corrections, conflicts, extracted clauses, suspicious notices).
 */
export function validateHumanReviewSubmission(payload = {}, todayIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  const data = payload && typeof payload === 'object' ? payload : {};

  if (data.website_trap && String(data.website_trap).trim() !== '') {
    errors.push('Automated submission rejected.');
    return errors;
  }

  if (!ALLOWED_SUBMISSION_TYPE_IDS.has(data.submissionType)) {
    errors.push('Select a valid submission type (correction, conflict, extracted clause, or suspicious notice).');
  }

  if (!Object.values(PROPERTY_CATEGORIES).includes(data.categoryId)) {
    errors.push('Select a valid property/asset category.');
  }

  const state = cleanSafeText(data.state || '', 80);
  if (!state || state.length < 2) {
    errors.push('State / UT or "National" scope is required.');
  }

  const summary = cleanSafeText(data.summary || '', MAX_SUBMISSION_LENGTH);
  if (!summary || summary.length < 15) {
    errors.push('Provide at least 15 characters describing the correction, conflict, or notice issue.');
  }

  const extractedClauseText = cleanSafeText(data.extractedClauseText || '', MAX_CLAUSE_LENGTH);
  if (data.submissionType === 'extracted_clause' && extractedClauseText.length < 10) {
    errors.push('Provide the extracted notice clause text (at least 10 characters) for human review.');
  }

  const piiSummary = containsProhibitedCredentialOrPii(summary);
  if (piiSummary.blocked) {
    errors.push(`Submission summary rejected: ${piiSummary.reason}`);
  }
  const piiClause = containsProhibitedCredentialOrPii(extractedClauseText);
  if (piiClause.blocked) {
    errors.push(`Extracted clause rejected: ${piiClause.reason}`);
  }

  const rawUrl = String(data.officialSourceUrl || '').trim();
  const sourceUnavailableConfirmed = Boolean(data.sourceUnavailableConfirmed);

  if (rawUrl) {
    if (!safeHttpUrl(rawUrl)) {
      errors.push('Official source URL must be a valid http:// or https:// link without credentials.');
    }
    if (!isValidDateValue(data.sourceDate)) {
      errors.push('Provide the official publication/circular date (YYYY-MM-DD) for the source URL.');
    } else if (String(data.sourceDate).trim() > todayIso) {
      errors.push('Official source date cannot be in the future.');
    }
  } else if (!sourceUnavailableConfirmed && data.submissionType !== 'suspicious_notice') {
    errors.push('Provide an official source URL and date, or confirm that no official URL is available yet.');
  }

  return errors;
}

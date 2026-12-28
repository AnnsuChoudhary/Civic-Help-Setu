/**
 * @file engine.js
 * @description Pure domain logic for freshness evaluation, authority routing,
 * collection route filtering, data-health metrics, receipt readiness tracking,
 * and privacy-redacted local report summaries (#6478).
 */

import { parseStrictIsoDate } from '../../services/ewasteCollectionService.js';
import {
  AGING_AFTER_DAYS,
  AUDIENCE_PROFILES,
  DEFAULT_AS_OF_DATE,
  DEPARTMENT_VARIATIONS,
  JURISDICTION_TIERS,
  MISLEADING_CLAIM_CATEGORIES,
  OFFICIAL_SOURCE_REFERENCES,
  PRODUCER_TAKEBACK_RULES,
  RECEIPT_CHECKLIST_ITEMS,
  STALE_AFTER_DAYS,
  STATE_AUTHORITY_MAP,
  VERIFICATION_STATUSES,
} from './catalog.js';
import { cleanLine, redactText, safeHttpUrl } from './privacy.js';
import { validateMisleadingClaimDraft } from './schema.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function toUtcMs(dateValue = DEFAULT_AS_OF_DATE) {
  const strict = parseStrictIsoDate(String(dateValue || '').slice(0, 10));
  if (!Number.isNaN(strict)) return strict;
  const fallback = parseStrictIsoDate(DEFAULT_AS_OF_DATE);
  return Number.isNaN(fallback) ? Date.now() : fallback;
}

/**
 * Evaluate freshness and reliability of any source or sample route record.
 * Never treats missing, future-dated, unavailable, conflicting, or superseded
 * records as verified.
 */
export function evaluateSourceFreshness(record, asOfDate = DEFAULT_AS_OF_DATE) {
  const explicitStatus = record?.verificationStatus || 'incomplete';
  const url = safeHttpUrl(record?.url || record?.sourceUrl || '');
  const checkedMs = parseStrictIsoDate(record?.lastVerifiedAt || '');

  if (explicitStatus === 'unavailable' || !url) {
    return {
      status: 'unavailable',
      badge: VERIFICATION_STATUSES.unavailable,
      ageDays: null,
      needsRecheck: true,
      reason: 'Source link is currently unavailable or missing. Check the official portal directly.',
    };
  }
  if (explicitStatus === 'superseded') {
    return {
      status: 'superseded',
      badge: VERIFICATION_STATUSES.superseded,
      ageDays: Number.isNaN(checkedMs) ? null : Math.max(0, Math.floor((toUtcMs(asOfDate) - checkedMs) / MS_PER_DAY)),
      needsRecheck: true,
      reason: record?.supersededBy
        ? `Superseded edition. Refer to: ${record.supersededBy}`
        : 'Superseded edition. Consult the latest official directory.',
    };
  }
  if (explicitStatus === 'conflicting') {
    return {
      status: 'conflicting',
      badge: VERIFICATION_STATUSES.conflicting,
      ageDays: Number.isNaN(checkedMs) ? null : Math.max(0, Math.floor((toUtcMs(asOfDate) - checkedMs) / MS_PER_DAY)),
      needsRecheck: true,
      reason: 'Conflicting authorization claims detected. Confirm directly with SPCB/PCC or CPCB.',
    };
  }
  if (Number.isNaN(checkedMs)) {
    return {
      status: 'incomplete',
      badge: VERIFICATION_STATUSES.incomplete,
      ageDays: null,
      needsRecheck: true,
      reason: 'Last-verified date is missing or invalid.',
    };
  }

  const ageDays = Math.floor((toUtcMs(asOfDate) - checkedMs) / MS_PER_DAY);
  if (ageDays < 0) {
    return {
      status: 'incomplete',
      badge: VERIFICATION_STATUSES.incomplete,
      ageDays,
      needsRecheck: true,
      reason: 'Verification date is in the future and requires editorial review.',
    };
  }
  if (explicitStatus === 'stale' || ageDays > STALE_AFTER_DAYS) {
    return {
      status: 'stale',
      badge: VERIFICATION_STATUSES.stale,
      ageDays,
      needsRecheck: true,
      reason: `Last verified ${ageDays} days ago (exceeds ${STALE_AFTER_DAYS}-day threshold). Re-check before acting.`,
    };
  }
  if (explicitStatus === 'incomplete') {
    return {
      status: 'incomplete',
      badge: VERIFICATION_STATUSES.incomplete,
      ageDays,
      needsRecheck: true,
      reason: 'Some publication metadata is incomplete. Confirm latest edition on the official portal.',
    };
  }
  if (ageDays > AGING_AFTER_DAYS) {
    return {
      status: 'verified',
      badge: VERIFICATION_STATUSES.verified,
      ageDays,
      needsRecheck: false,
      agingWarning: `Verified ${ageDays} days ago — confirm active status before large handovers.`,
      reason: `Verified within ${STALE_AFTER_DAYS} days.`,
    };
  }
  return {
    status: 'verified',
    badge: VERIFICATION_STATUSES.verified,
    ageDays,
    needsRecheck: false,
    reason: `Verified ${ageDays} day(s) ago against official portal reference.`,
  };
}

/**
 * Filter collection routes by text query, audience, state, district,
 * channel type, department, and computed verification status.
 */
export function filterTakebackRoutes(routes = [], filters = {}, asOfDate = DEFAULT_AS_OF_DATE) {
  const query = cleanLine(filters.query || '', 120).toLowerCase();
  const audience = filters.audience || 'all';
  const state = filters.state || 'all';
  const district = filters.district || 'all';
  const channelType = filters.channelType || 'all';
  const department = filters.department || 'all';
  const verificationStatus = filters.verificationStatus || 'all';

  return routes.filter((route) => {
    const freshness = evaluateSourceFreshness(route, asOfDate);
    if (audience !== 'all' && !(route.audienceSupport || []).includes(audience)) return false;
    if (state !== 'all' && route.state !== state) return false;
    if (district !== 'all' && route.district !== district) return false;
    if (channelType !== 'all' && route.channelType !== channelType) return false;
    if (department !== 'all' && route.department !== department) return false;
    if (verificationStatus !== 'all' && freshness.status !== verificationStatus) return false;

    if (query) {
      const haystack = [
        route.name,
        route.state,
        route.district,
        route.issuingAuthority,
        route.notes,
        ...(route.acceptedCategories || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Summarize data health counts across any list of source/route records.
 */
export function summarizeDataHealth(records = [], asOfDate = DEFAULT_AS_OF_DATE) {
  const counts = {
    total: records.length,
    verified: 0,
    stale: 0,
    incomplete: 0,
    conflicting: 0,
    unavailable: 0,
    superseded: 0,
    needsAttention: 0,
  };

  for (const record of records) {
    const { status, needsRecheck } = evaluateSourceFreshness(record, asOfDate);
    if (Object.hasOwn(counts, status)) {
      counts[status] += 1;
    }
    if (needsRecheck) {
      counts.needsAttention += 1;
    }
  }
  return counts;
}

/**
 * Resolve state/department-aware authority routing, steps, documents, and
 * official portal links for households, institutions, and bulk consumers.
 */
export function routeAuthorityGuidance({
  audience = 'household',
  state = 'All India',
  district = '',
  department = 'general_environment',
} = {}) {
  const profile =
    AUDIENCE_PROFILES.find((item) => item.id === audience) || AUDIENCE_PROFILES[0];
  const stateInfo = STATE_AUTHORITY_MAP[state] || STATE_AUTHORITY_MAP['All India'];
  const deptInfo =
    DEPARTMENT_VARIATIONS.find((item) => item.id === department) || DEPARTMENT_VARIATIONS[0];
  const applicableRules = PRODUCER_TAKEBACK_RULES.filter((rule) =>
    rule.appliesTo.includes(profile.id),
  );
  const sources = OFFICIAL_SOURCE_REFERENCES.filter((src) =>
    profile.primarySourceIds.includes(src.id),
  );
  const cleanDistrict = cleanLine(district, 80);

  return {
    audience: profile,
    state: state in STATE_AUTHORITY_MAP ? state : 'All India',
    district: cleanDistrict,
    stateAuthority: stateInfo,
    department: deptInfo,
    applicableRules,
    sources,
    steps: [
      `Confirm your category: ${profile.shortLabel} (CPCB EPR portal registration required: ${profile.eprPortalRegistrationRequired ? 'Yes' : 'No'}).`,
      `Check the primary regulator for ${state in STATE_AUTHORITY_MAP ? state : 'your State/UT'}: ${stateInfo.authorityName}${cleanDistrict ? ` (confirm regional office for ${cleanDistrict})` : ''}.`,
      `Cross-check any producer take-back or recycler claim against the CPCB E-Waste EPR Portal before handing over devices.`,
      'Prepare your handover checklist and request a dated acknowledgement naming the receiving entity and device categories.',
      'If a collector refuses a receipt or makes misleading authorization claims, record a redacted local summary and escalate via SPCB/PCC or CPGRAMS.',
    ],
    officialStatusNote:
      'Guidance only — Civic Help Setu does not verify eligibility, active CTOs, or submit filings on your behalf.',
  };
}

/**
 * Group producer take-back rules cleanly by jurisdiction tier.
 */
export function groupRulesByJurisdiction(rules = PRODUCER_TAKEBACK_RULES) {
  return JURISDICTION_TIERS.map((tier) => ({
    ...tier,
    rules: rules.filter((rule) => rule.jurisdictionTier === tier.id),
  })).filter((group) => group.rules.length > 0);
}

/**
 * Track receipt checklist completion separating required vs optional checks.
 */
export function evaluateReceiptReadiness(checkedIds = [], items = RECEIPT_CHECKLIST_ITEMS) {
  const checkedSet = new Set(Array.isArray(checkedIds) ? checkedIds : []);
  const requiredItems = items.filter((item) => item.required);
  const completedRequired = requiredItems.filter((item) => checkedSet.has(item.id)).length;
  const totalCompleted = items.filter((item) => checkedSet.has(item.id)).length;

  return {
    totalItems: items.length,
    totalCompleted,
    requiredCount: requiredItems.length,
    completedRequired,
    isReady: completedRequired === requiredItems.length,
    missingRequired: requiredItems
      .filter((item) => !checkedSet.has(item.id))
      .map((item) => item.label),
  };
}

/**
 * Build a redacted, non-submitting local draft summary for misleading collection claims.
 */
export function buildLocalReportSummary(draft = {}) {
  const validation = validateMisleadingClaimDraft(draft);
  const categoryObj = MISLEADING_CLAIM_CATEGORIES.find((item) => item.id === draft.category);
  const stateInfo = STATE_AUTHORITY_MAP[draft.state] || STATE_AUTHORITY_MAP['All India'];

  return {
    status: 'local_draft_not_submitted',
    label: 'LOCAL DRAFT — NOT SUBMITTED TO GOVERNMENT',
    valid: validation.valid,
    fieldErrors: validation.fieldErrors,
    privacyWarnings: validation.privacyWarnings,
    preparedAt: new Date().toISOString().slice(0, 10),
    categoryLabel: categoryObj ? categoryObj.label : 'Unspecified claim type',
    state: draft.state || '',
    district: redactText(cleanLine(draft.district || '', 80), 80),
    observedDate: cleanLine(draft.observedDate || '', 20),
    claimedEntity: redactText(cleanLine(draft.claimedEntity || '', 120), 120),
    referenceNote: redactText(cleanLine(draft.referenceNote || '', 160), 160),
    claimUrl: safeHttpUrl(draft.claimUrl || ''),
    summary: redactText(draft.summary || '', 600),
    escalationChannels: [
      { label: stateInfo.authorityName, url: stateInfo.portalUrl },
      { label: 'CPCB E-Waste Portal', url: 'https://cpcb.nic.in/e-waste/' },
      { label: 'CPGRAMS Public Grievance Portal', url: 'https://pgportal.gov.in/' },
    ],
  };
}

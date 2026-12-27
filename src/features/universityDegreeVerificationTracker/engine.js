/**
 * @file engine.js
 * @description Pure domain logic for filtering universities, evaluating source freshness,
 * resolving authorities & escalation ladders, validating dispatch tracking entries, and
 * building redacted follow-up summaries (#6493).
 */

import {
  APPLICANT_CHANNELS,
  CATALOG_REFERENCE_DATE,
  DISPATCH_STATUSES,
  NATIONAL_SOURCES,
  NON_SUBMISSION_NOTICE,
  SERVICE_TYPES,
  SOURCE_STALE_DAYS,
  UNIVERSITIES,
} from './catalog.js';
import {
  detectUnofficialPaymentSignals,
  maskReference,
  redactSensitiveText,
  safeHttpUrl,
  sanitizePlainText,
  sanitizeTrackerEntry,
} from './privacy.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoDateUtc(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr.trim())) return null;
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ms;
}

/**
 * Evaluates whether an official source entry is current, stale, unavailable, or missing a date.
 */
export function evaluateSourceFreshness(
  source,
  referenceDate = CATALOG_REFERENCE_DATE,
  staleDays = SOURCE_STALE_DAYS
) {
  if (!source || typeof source !== 'object') {
    return { status: 'unavailable', ageDays: null, label: 'Unavailable', needsVerification: true };
  }

  if (source.availability === 'unavailable') {
    return {
      status: 'unavailable',
      ageDays: null,
      label: 'Unavailable',
      needsVerification: true,
      warning:
        'This official source could not be confirmed in the current snapshot. Open the university portal directly to verify active rules, fees, and forms.',
    };
  }

  const refMs = parseIsoDateUtc(referenceDate);
  const verifiedMs = parseIsoDateUtc(source.lastVerifiedDate);

  if (refMs === null || verifiedMs === null) {
    return {
      status: 'missing_date',
      ageDays: null,
      label: 'Date Missing',
      needsVerification: true,
      warning:
        'Last-verified date is missing or invalid. Treat details as unverified until confirmed on the official portal.',
    };
  }

  const ageDays = Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return {
      status: 'current',
      ageDays: 0,
      label: 'Current',
      needsVerification: false,
      warning: '',
    };
  }

  if (ageDays > staleDays) {
    return {
      status: 'stale',
      ageDays,
      label: `Stale (${ageDays}d ago)`,
      needsVerification: true,
      warning: `Last verified ${ageDays} days ago (over the ${staleDays}-day review threshold). Confirm current fees and circulars directly on the official portal.`,
    };
  }

  return {
    status: 'current',
    ageDays,
    label: `Current (${ageDays}d ago)`,
    needsVerification: false,
    warning: '',
  };
}

/**
 * Returns sorted unique filter options derived from the university catalog.
 */
export function getFilterOptions(universities = UNIVERSITIES) {
  const states = Array.from(new Set(universities.map((u) => u.state))).sort();
  const districts = Array.from(new Set(universities.map((u) => u.district))).sort();
  const types = Array.from(
    new Map(universities.map((u) => [u.universityType, u.universityTypeLabel])).entries()
  ).map(([id, label]) => ({ id, label }));

  return { states, districts, types };
}

/**
 * Filters universities by state, district, university type, applicant channel, availability, and search query.
 */
export function filterUniversities(universities = UNIVERSITIES, filters = {}) {
  const query = sanitizePlainText(filters.query || '', { max: 120, multiline: false }).toLowerCase();
  const state = filters.state || 'all';
  const district = filters.district || 'all';
  const universityType = filters.universityType || 'all';
  const applicantChannel = filters.applicantChannel || 'all';
  const freshnessFilter = filters.freshness || 'all';
  const refDate = filters.referenceDate || CATALOG_REFERENCE_DATE;

  return universities.filter((uni) => {
    if (state !== 'all' && uni.state !== state) return false;
    if (district !== 'all' && uni.district !== district) return false;
    if (universityType !== 'all' && uni.universityType !== universityType) return false;
    if (applicantChannel === 'affiliated_college' && !uni.supportsAffiliatedColleges) return false;
    if (applicantChannel === 'university_department' && uni.supportsAffiliatedColleges === undefined) return false;

    const freshness = evaluateSourceFreshness(uni, refDate);
    if (freshnessFilter === 'current' && freshness.status !== 'current') return false;
    if (freshnessFilter === 'needs_review' && !freshness.needsVerification) return false;

    if (query) {
      const haystack = [
        uni.name,
        uni.shortName,
        uni.state,
        uni.district,
        uni.primaryAuthority,
        uni.departmentNotes,
        uni.universityTypeLabel,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Builds an authority, checklist, and escalation guide for a specific university, service type, and channel.
 */
export function buildServiceGuide(
  university,
  serviceTypeId = 'degree_verification',
  applicantChannelId = 'affiliated_college',
  referenceDate = CATALOG_REFERENCE_DATE
) {
  if (!university) return null;

  const service =
    SERVICE_TYPES.find((item) => item.id === serviceTypeId) || SERVICE_TYPES[0];
  const effectiveChannelId =
    applicantChannelId === 'affiliated_college' && !university.supportsAffiliatedColleges
      ? 'university_department'
      : applicantChannelId;
  const channel =
    APPLICANT_CHANNELS.find((item) => item.id === effectiveChannelId) || APPLICANT_CHANNELS[1];
  const guide = university.serviceGuides?.[service.id] || {
    steps: [],
    requiredDocuments: [],
    feeCheckHint: 'Confirm current fee schedule on the official university portal.',
  };
  const freshness = evaluateSourceFreshness(university, referenceDate);

  const docs = guide.requiredDocuments.map((label, idx) => ({
    id: `${university.id}_${service.id}_doc_${idx}`,
    label,
    required: !/only if|when third-party|if applicable|if dispatched/i.test(label),
    channelNote:
      effectiveChannelId === 'affiliated_college' && /college|principal/i.test(label)
        ? 'Check affiliated college forwarding endorsement requirement first.'
        : '',
  }));

  const escalation = (university.escalationLadder || []).filter((step) => {
    if (effectiveChannelId !== 'affiliated_college' && step.level === 1 && /affiliated college/i.test(step.office)) {
      return false;
    }
    return true;
  });

  return {
    university,
    service,
    channel,
    channelFallbackApplied:
      applicantChannelId === 'affiliated_college' && !university.supportsAffiliatedColleges,
    freshness,
    steps: guide.steps,
    documents: docs,
    feeCheckHint: guide.feeCheckHint,
    escalationLadder: escalation,
    safeSources: (university.sources || []).map((src) => ({
      ...src,
      safeUrl: safeHttpUrl(src.url),
      freshness: evaluateSourceFreshness(src, referenceDate),
    })),
  };
}

/**
 * Validates a user-entered dispatch/application tracking entry before adding it locally.
 */
export function validateTrackerEntry(rawEntry = {}, referenceDate = CATALOG_REFERENCE_DATE) {
  const errors = {};
  const label = sanitizePlainText(rawEntry.label || '', { max: 120, multiline: false });
  const applicationRef = sanitizePlainText(rawEntry.applicationRef || '', { max: 80, multiline: false });
  const applicationDate = sanitizePlainText(rawEntry.applicationDate || '', { max: 20, multiline: false });
  const universityId = sanitizePlainText(rawEntry.universityId || '', { max: 80, multiline: false });
  const serviceType = sanitizePlainText(rawEntry.serviceType || '', { max: 60, multiline: false });
  const status = sanitizePlainText(rawEntry.status || '', { max: 60, multiline: false });

  if (!label || label.length < 3) {
    errors.label = 'Enter a short non-sensitive label (at least 3 characters), e.g., "Transcript request".';
  }
  if (!UNIVERSITIES.some((u) => u.id === universityId)) {
    errors.universityId = 'Select a supported university from the list.';
  }
  if (!SERVICE_TYPES.some((s) => s.id === serviceType)) {
    errors.serviceType = 'Select a service type.';
  }
  if (!DISPATCH_STATUSES.some((st) => st.id === status)) {
    errors.status = 'Select a valid current status.';
  }
  if (!applicationRef || applicationRef.length < 3) {
    errors.applicationRef = 'Enter a placeholder or official application reference (at least 3 characters).';
  }

  if (applicationDate) {
    const appMs = parseIsoDateUtc(applicationDate);
    const refMs = parseIsoDateUtc(referenceDate);
    if (appMs === null) {
      errors.applicationDate = 'Use a valid YYYY-MM-DD date.';
    } else if (refMs !== null && appMs > refMs) {
      errors.applicationDate = 'Application date cannot be in the future.';
    }
  }

  const sanitizedResult = sanitizeTrackerEntry({
    ...rawEntry,
    label,
    applicationRef,
    applicationDate,
    universityId,
    serviceType,
    status,
  });

  // Also check raw notes for payment warnings directly
  const rawPaymentCheck = detectUnofficialPaymentSignals(
    `${rawEntry.notes || ''} ${rawEntry.feeReceiptRef || ''} ${rawEntry.label || ''}`
  );
  const allPaymentWarnings = Array.from(
    new Set([...sanitizedResult.paymentWarnings, ...rawPaymentCheck.warnings])
  );

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    entry: sanitizedResult.entry,
    hadSensitiveData: sanitizedResult.hadSensitiveData,
    redactedKinds: sanitizedResult.redactedKinds,
    hasPaymentWarning: allPaymentWarnings.length > 0,
    paymentWarnings: allPaymentWarnings,
  };
}

/**
 * Returns the full source register across national sources and all universities with freshness metadata.
 */
export function buildSourceRegister(referenceDate = CATALOG_REFERENCE_DATE) {
  const national = NATIONAL_SOURCES.map((src) => ({
    ...src,
    scopeGroup: 'National / Regulator',
    safeUrl: safeHttpUrl(src.url),
    freshness: evaluateSourceFreshness(src, referenceDate),
  }));

  const institutional = UNIVERSITIES.flatMap((uni) =>
    (uni.sources || []).map((src) => ({
      ...src,
      scopeGroup: `${uni.shortName} (${uni.state})`,
      safeUrl: safeHttpUrl(src.url),
      freshness: evaluateSourceFreshness(src, referenceDate),
    }))
  );

  const all = [...national, ...institutional];
  const counts = {
    total: all.length,
    current: all.filter((s) => s.freshness.status === 'current').length,
    stale: all.filter((s) => s.freshness.status === 'stale').length,
    unavailable: all.filter((s) => s.freshness.status === 'unavailable').length,
    missingDate: all.filter((s) => s.freshness.status === 'missing_date').length,
  };

  return { all, national, institutional, counts };
}

/**
 * Builds a privacy-safe, plain-text follow-up summary for printing or downloading.
 * References are masked by default when maskRefs is true.
 */
export function buildFollowUpSummaryText(entries = [], { maskRefs = true } = {}) {
  const lines = [
    'Civic Help Setu — Degree Verification, Duplicate Certificate & Transcript Summary',
    `Notice: ${NON_SUBMISSION_NOTICE}`,
    '',
  ];

  if (!entries.length) {
    lines.push('No tracker entries recorded locally.');
    return lines.join('\n');
  }

  entries.forEach((item, index) => {
    const uni = UNIVERSITIES.find((u) => u.id === item.universityId);
    const service = SERVICE_TYPES.find((s) => s.id === item.serviceType);
    const status = DISPATCH_STATUSES.find((st) => st.id === item.status);
    const appRef = maskRefs ? maskReference(item.applicationRef) : redactSensitiveText(item.applicationRef).text;
    const feeRef = item.feeReceiptRef
      ? maskRefs
        ? maskReference(item.feeReceiptRef)
        : redactSensitiveText(item.feeReceiptRef).text
      : 'Not recorded';
    const trackRef = item.trackingRef
      ? maskRefs
        ? maskReference(item.trackingRef)
        : redactSensitiveText(item.trackingRef).text
      : 'Not recorded';

    lines.push(`${index + 1}. ${redactSensitiveText(item.label).text}${item.isSample ? ' [SAMPLE]' : ''}`);
    lines.push(`   University: ${uni ? uni.name : item.universityId}`);
    lines.push(`   Service: ${service ? service.label : item.serviceType}`);
    lines.push(`   Status: ${status ? status.label : item.status}`);
    lines.push(`   Application Ref: ${appRef} | Date: ${item.applicationDate || 'Not recorded'}`);
    lines.push(`   Official Fee Receipt Ref: ${feeRef} | Dispatch Tracking Ref: ${trackRef}`);
    if (item.notes) {
      lines.push(`   Notes: ${redactSensitiveText(item.notes).text}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

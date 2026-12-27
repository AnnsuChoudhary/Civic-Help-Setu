/**
 * @file engine.js
 * @description Pure domain logic for freshness/staleness evaluation, safe
 * alternate route guarding, multi-filter search, authority resolution,
 * immutable notice history appending, and redacted printable summaries (#6488).
 */

import {
  AGING_HOURS_THRESHOLD,
  DEFAULT_AS_OF_ISO,
  REFERENCE_STALE_DAYS_THRESHOLD,
  STALE_HOURS_THRESHOLD,
} from './catalog.js';
import { redactSensitiveText } from './privacy.js';
import { parseIsoDateStrict, parseIsoTimestampStrict } from './schema.js';

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Formats an ISO timestamp in India Standard Time (IST / Asia/Kolkata) so
 * citizens always see unambiguous regional notice timing.
 */
export function formatIstTimestamp(isoString) {
  const dt = parseIsoTimestampStrict(isoString);
  if (!dt) return 'Timestamp unavailable';
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dt);
    return `${formatted} IST`;
  } catch {
    return `${dt.toISOString()} UTC`;
  }
}

/**
 * Evaluates time-sensitivity of a closure notice relative to `asOfIso`.
 *
 * Returns one of: 'fresh' | 'aging' | 'stale' | 'unavailable'
 */
export function evaluateNoticeFreshness(
  notice,
  asOfIso = DEFAULT_AS_OF_ISO,
  { agingHours = AGING_HOURS_THRESHOLD, staleHours = STALE_HOURS_THRESHOLD } = {},
) {
  if (!notice || notice.verificationStatus === 'unavailable' || notice.status === 'unavailable') {
    return {
      state: 'unavailable',
      ageHours: null,
      label: 'Source unavailable',
      routingSafe: false,
      warning: 'Official notice source could not be verified. Do not route using this entry.',
    };
  }

  const verifiedAt = parseIsoTimestampStrict(notice.lastVerifiedAt);
  const now = parseIsoTimestampStrict(asOfIso) || new Date(DEFAULT_AS_OF_ISO);

  if (!verifiedAt) {
    return {
      state: 'stale',
      ageHours: null,
      label: 'Unverified timestamp',
      routingSafe: false,
      warning: 'Missing verification timestamp. Verify directly with the issuing authority before travelling.',
    };
  }

  const ageHours = Math.max(0, Math.round(((now.getTime() - verifiedAt.getTime()) / MS_PER_HOUR) * 10) / 10);

  if (notice.verificationStatus === 'conflicting' || notice.status === 'conflicting') {
    return {
      state: 'stale',
      ageHours,
      label: 'Conflicting sources',
      routingSafe: false,
      warning: 'Conflicting official notices detected. Do not rely on the alternate route until reconciled.',
    };
  }

  if (notice.verificationStatus === 'superseded' || notice.status === 'superseded') {
    return {
      state: 'stale',
      ageHours,
      label: 'Superseded notice',
      routingSafe: false,
      warning: 'This notice has been replaced by a newer version. Check the latest version history entry.',
    };
  }

  if (notice.verificationStatus === 'stale' || ageHours > staleHours) {
    return {
      state: 'stale',
      ageHours,
      label: `Stale (${Math.floor(ageHours)}h old)`,
      routingSafe: false,
      warning: `Last verified over ${staleHours} hours ago. Alternate route guidance is blocked until re-verified.`,
    };
  }

  if (ageHours > agingHours) {
    return {
      state: 'aging',
      ageHours,
      label: `Verify soon (${Math.floor(ageHours)}h old)`,
      routingSafe: true,
      warning: `Last verified ${Math.floor(ageHours)} hours ago. Confirm on-site signage and official portal before departure.`,
    };
  }

  return {
    state: 'fresh',
    ageHours,
    label: `Recently verified (${Math.floor(ageHours)}h ago)`,
    routingSafe: true,
    warning: '',
  };
}

/**
 * Evaluates whether a static official portal reference is overdue for review
 * (>180 days since lastVerifiedAt).
 */
export function evaluateReferenceFreshness(
  reference,
  asOfDate = DEFAULT_AS_OF_ISO.slice(0, 10),
  maxDays = REFERENCE_STALE_DAYS_THRESHOLD,
) {
  const verified = parseIsoDateStrict(reference?.lastVerifiedAt);
  const now = parseIsoDateStrict(asOfDate);
  if (!verified || !now) {
    return { isStale: true, ageDays: null, label: 'Review date missing' };
  }
  const ageDays = Math.max(0, Math.floor((now.getTime() - verified.getTime()) / MS_PER_DAY));
  if (ageDays > maxDays) {
    return { isStale: true, ageDays, label: `Overdue review (${ageDays}d old)` };
  }
  return { isStale: false, ageDays, label: `Verified ${ageDays}d ago` };
}

/**
 * Safe alternate route guard: refuses to recommend an alternate route if the
 * parent closure notice is stale, unavailable, conflicting, or superseded.
 */
export function getSafeAlternateRouteGuidance(notice, asOfIso = DEFAULT_AS_OF_ISO) {
  if (!notice?.alternateRoute) {
    return {
      hasRoute: false,
      allowed: false,
      reason: 'No alternate route advisory is attached to this official notice record.',
      route: null,
    };
  }

  const freshness = evaluateNoticeFreshness(notice, asOfIso);
  if (!freshness.routingSafe) {
    return {
      hasRoute: true,
      allowed: false,
      reason: freshness.warning || 'Alternate route blocked because closure data is not current.',
      freshness,
      route: null,
    };
  }

  const routeVerified = parseIsoTimestampStrict(notice.alternateRoute.verifiedAt);
  const now = parseIsoTimestampStrict(asOfIso) || new Date(DEFAULT_AS_OF_ISO);
  if (!routeVerified || (now.getTime() - routeVerified.getTime()) / MS_PER_HOUR > STALE_HOURS_THRESHOLD) {
    return {
      hasRoute: true,
      allowed: false,
      reason: 'Alternate route advisory timestamp is missing or older than 72 hours. Do not route using this advisory.',
      freshness,
      route: null,
    };
  }

  return {
    hasRoute: true,
    allowed: true,
    reason: 'Advisory is within the 72-hour verification window. Confirm local signage and police advisories before travel.',
    freshness,
    route: notice.alternateRoute,
  };
}

/**
 * Filters closure notices by search text, state, district, department, status,
 * and routing-safety toggles.
 */
export function filterClosureNotices(notices = [], filters = {}, asOfIso = DEFAULT_AS_OF_ISO) {
  const q = String(filters.query || '').trim().toLowerCase();

  return notices.filter((notice) => {
    if (filters.state && filters.state !== 'all' && notice.state !== filters.state) return false;
    if (filters.district && filters.district !== 'all' && notice.district !== filters.district) return false;
    if (filters.department && filters.department !== 'all' && notice.department !== filters.department) return false;
    if (filters.status && filters.status !== 'all' && notice.status !== filters.status) return false;

    const freshness = evaluateNoticeFreshness(notice, asOfIso);
    if (filters.freshnessFilter === 'routing_safe' && !freshness.routingSafe) return false;
    if (filters.freshnessFilter === 'flagged' && freshness.routingSafe) return false;

    if (q) {
      const haystack = [
        notice.noticeCode,
        notice.title,
        notice.state,
        notice.district,
        notice.department,
        notice.issuingAuthority,
        notice.corridor,
        notice.summary,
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
 * Resolves matching authority directory entries for a citizen's selected
 * state, district, and optional department.
 */
export function resolveAuthorities(authorities = [], { state = 'all', district = 'all', department = 'all' } = {}) {
  return authorities.filter((entry) => {
    if (state !== 'all' && entry.state !== state) return false;
    if (district !== 'all' && entry.district !== district) return false;
    if (department !== 'all' && entry.department !== department) return false;
    return true;
  });
}

/**
 * Returns chronological notice history (oldest -> newest or newest -> oldest)
 * without mutating the source array.
 */
export function getSortedNoticeHistory(notice, { newestFirst = true } = {}) {
  const versions = Array.isArray(notice?.versions) ? [...notice.versions] : [];
  versions.sort((a, b) => {
    const tA = Date.parse(a.recordedAt || '') || 0;
    const tB = Date.parse(b.recordedAt || '') || 0;
    return newestFirst ? tB - tA : tA - tB;
  });
  return versions;
}

/**
 * Appends an immutable update entry to a notice's preserved history.
 * Only reviewer role is allowed to record verification/reconciliation entries.
 */
export function appendNoticeVersion(notice, { role = 'citizen', authority, status, changeSummary, sourceUrl, recordedAt }) {
  if (role !== 'reviewer') {
    return {
      ok: false,
      error: 'Only verified reviewers can append official verification updates. Citizen entries remain local drafts.',
      notice,
    };
  }
  const cleanSummary = redactSensitiveText(changeSummary, { maxLength: 400 }).text;
  if (cleanSummary.length < 10) {
    return {
      ok: false,
      error: 'Provide a clear change summary (at least 10 characters).',
      notice,
    };
  }
  if (!String(authority || '').trim()) {
    return { ok: false, error: 'Issuing authority is required for history updates.', notice };
  }
  if (!parseIsoTimestampStrict(recordedAt)) {
    return { ok: false, error: 'Valid ISO timestamp is required.', notice };
  }

  const nextVersionNumber = (Array.isArray(notice.versions) ? notice.versions.length : 0) + 1;
  const newVersion = {
    version: `v${nextVersionNumber}`,
    recordedAt,
    authority: String(authority).trim(),
    status,
    changeSummary: cleanSummary,
    sourceUrl: sourceUrl || notice.sourceUrl,
  };

  return {
    ok: true,
    notice: {
      ...notice,
      status,
      verificationStatus:
        status === 'unavailable'
          ? 'unavailable'
          : status === 'conflicting'
            ? 'conflicting'
            : status === 'superseded'
              ? 'superseded'
              : 'verified',
      lastVerifiedAt: recordedAt,
      versions: [...(notice.versions || []), newVersion],
    },
  };
}

/**
 * Builds a printable, privacy-redacted summary string for a citizen's selected
 * road check and reference notes. Never claims official submission.
 */
export function buildPrintableSummary({ notice, referenceEntries = [], asOfIso = DEFAULT_AS_OF_ISO }) {
  const lines = [
    'Civic Help Setu — Landslide Road Closure Reference Summary',
    'Notice: Independent civic-information tool. Not an official government order or submission receipt.',
    `Generated reference view as of: ${formatIstTimestamp(asOfIso)}`,
    '',
  ];

  if (notice) {
    const freshness = evaluateNoticeFreshness(notice, asOfIso);
    const routeCheck = getSafeAlternateRouteGuidance(notice, asOfIso);
    lines.push(`Selected Notice: ${notice.noticeCode} — ${notice.title}`);
    lines.push(`Jurisdiction: ${notice.state} / ${notice.district} (${notice.department})`);
    lines.push(`Issuing Authority: ${notice.issuingAuthority}`);
    lines.push(`Status: ${notice.status} | Freshness: ${freshness.label}`);
    lines.push(`Last Verified: ${notice.lastVerifiedAt ? formatIstTimestamp(notice.lastVerifiedAt) : 'Unavailable'}`);
    lines.push(`Official Source: ${notice.sourceUrl}`);
    lines.push(
      routeCheck.allowed
        ? `Alternate Route Advisory (verify on-site): ${routeCheck.route.label}`
        : `Alternate Route Advisory: BLOCKED — ${routeCheck.reason}`,
    );
    lines.push('');
  }

  if (referenceEntries.length > 0) {
    lines.push('Saved Local Reference Notes (unverified by any authority):');
    referenceEntries.forEach((entry, idx) => {
      lines.push(
        `${idx + 1}. [${entry.observedDate}] ${entry.state} / ${entry.district} — ${redactSensitiveText(entry.corridorLabel).text}` +
          (entry.referenceCode ? ` (Ref: ${redactSensitiveText(entry.referenceCode).text})` : ''),
      );
    });
  } else {
    lines.push('Saved Local Reference Notes: None recorded.');
  }

  return lines.join('\n');
}

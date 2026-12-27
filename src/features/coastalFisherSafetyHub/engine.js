/**
 * @file engine.js
 * @description Pure domain logic for freshness/expiry evaluation, notice
 * supersession and conflict detection, contact validity gating, authority
 * routing, filtering, and privacy-safe printable summary generation (#6484).
 *
 * SAFETY INVARIANT:
 * This engine never generates weather/navigation warnings and never declares
 * waters "safe" or fishing "permitted"/"allowed".
 */

import {
  DEFAULT_REFERENCE_DATE,
  DEFAULT_REFERENCE_ISO,
  EMERGENCY_CONTACTS,
  OFFICIAL_SOURCES,
  SITUATION_GUIDES,
  STATE_PROFILES,
} from './catalog.js';
import {
  FRESHNESS_WINDOWS_DAYS,
  isValidIsoDate,
  isValidIsoDateTime,
} from './schema.js';
import { sanitizePlainText } from '../../utils/safeContent.js';

const MS_PER_HOUR = 3600 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const IST_MONTHS = Object.freeze([
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]);

/**
 * Formats an ISO-8601 timestamp deterministically in IST (+05:30).
 * Returns "Not confirmed" when null/invalid so no date is ever fabricated.
 */
export function formatDateTimeIST(isoString) {
  if (!isoString || !isValidIsoDateTime(isoString)) return 'Not confirmed';
  const utcMs = Date.parse(isoString);
  const istMs = utcMs + 5.5 * MS_PER_HOUR;
  const d = new Date(istMs);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = IST_MONTHS[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm} IST`;
}

/**
 * Computes whole calendar day difference (to - from). Returns null on invalid dates.
 */
export function calendarDaysBetween(fromIsoDate, toIsoDate) {
  if (!isValidIsoDate(fromIsoDate) || !isValidIsoDate(toIsoDate)) return null;
  const [fy, fm, fd] = fromIsoDate.split('-').map(Number);
  const [ty, tm, td] = toIsoDate.split('-').map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / MS_PER_DAY);
}

/**
 * Evaluates a single notice's temporal lifecycle and verification freshness.
 */
export function evaluateNoticeTiming(notice, referenceIso = DEFAULT_REFERENCE_ISO) {
  const refMs = isValidIsoDateTime(referenceIso)
    ? Date.parse(referenceIso)
    : Date.parse(DEFAULT_REFERENCE_ISO);
  const refDate = (isValidIsoDateTime(referenceIso) ? referenceIso : DEFAULT_REFERENCE_ISO).slice(0, 10);

  const windowDays =
    FRESHNESS_WINDOWS_DAYS[notice.category] ?? FRESHNESS_WINDOWS_DAYS.official_source;
  const verificationAgeDays = calendarDaysBetween(notice.lastVerifiedDate, refDate);
  const isStale =
    verificationAgeDays === null ||
    verificationAgeDays < 0 ||
    verificationAgeDays > windowDays;

  if (notice.feedUnavailable) {
    return {
      lifecycle: 'unavailable',
      isExpired: false,
      isIncomplete: notice.expiresAt === null || notice.expiresAt === undefined,
      isStale,
      verificationAgeDays,
      windowDays,
      remainingHours: null,
      timingSummary: 'Official status feed could not be reached. Open the source portal directly.',
    };
  }

  if (!isValidIsoDateTime(notice.issuedAt)) {
    return {
      lifecycle: 'invalid_time',
      isExpired: false,
      isIncomplete: true,
      isStale: true,
      verificationAgeDays,
      windowDays,
      remainingHours: null,
      timingSummary: 'Issue time is missing or invalid — verify directly with the issuing authority.',
    };
  }

  if (notice.expiresAt === null || notice.expiresAt === undefined) {
    return {
      lifecycle: 'expiry_unconfirmed',
      isExpired: false,
      isIncomplete: true,
      isStale,
      verificationAgeDays,
      windowDays,
      remainingHours: null,
      timingSummary: 'No expiry time published by source — do not assume this notice has ended.',
    };
  }

  if (!isValidIsoDateTime(notice.expiresAt) || Date.parse(notice.expiresAt) < Date.parse(notice.issuedAt)) {
    return {
      lifecycle: 'invalid_time',
      isExpired: false,
      isIncomplete: true,
      isStale: true,
      verificationAgeDays,
      windowDays,
      remainingHours: null,
      timingSummary: 'Expiry timestamp is invalid or precedes issue time.',
    };
  }

  const expiresMs = Date.parse(notice.expiresAt);
  const diffHours = (expiresMs - refMs) / MS_PER_HOUR;

  if (expiresMs < refMs) {
    return {
      lifecycle: 'expired',
      isExpired: true,
      isIncomplete: false,
      isStale,
      verificationAgeDays,
      windowDays,
      remainingHours: Math.round(diffHours),
      timingSummary:
        'Listed window has ended. Expired notices do NOT confirm calm seas or departure clearance — check fresh official bulletins.',
    };
  }

  const roundedRemaining = Math.max(1, Math.round(diffHours));
  return {
    lifecycle: 'active',
    isExpired: false,
    isIncomplete: false,
    isStale,
    verificationAgeDays,
    windowDays,
    remainingHours: roundedRemaining,
    timingSummary: `Listed window ends in approx. ${roundedRemaining} hour${roundedRemaining === 1 ? '' : 's'} (IST).`,
  };
}

/**
 * Analyzes an entire list of notices to resolve explicit supersessions and
 * detect conflicting non-superseded entries sharing the same scopeKey.
 */
export function analyzeNoticeCollection(notices = [], referenceIso = DEFAULT_REFERENCE_ISO) {
  const byId = new Map(notices.map((n) => [n.id, n]));
  const supersededBy = new Map();

  for (const newer of notices) {
    if (!newer.supersedesId) continue;
    const older = byId.get(newer.supersedesId);
    if (
      older &&
      older.scopeKey === newer.scopeKey &&
      isValidIsoDateTime(newer.issuedAt) &&
      isValidIsoDateTime(older.issuedAt) &&
      Date.parse(newer.issuedAt) > Date.parse(older.issuedAt)
    ) {
      supersededBy.set(older.id, newer.id);
    }
  }

  const candidateByScope = new Map();
  for (const n of notices) {
    if (supersededBy.has(n.id) || n.feedUnavailable) continue;
    const list = candidateByScope.get(n.scopeKey) || [];
    list.push(n);
    candidateByScope.set(n.scopeKey, list);
  }

  const conflictIds = new Set();
  for (const group of candidateByScope.values()) {
    if (group.length < 2) continue;
    const expiries = new Set(group.map((item) => item.expiresAt ?? 'MISSING'));
    if (expiries.size > 1) {
      for (const item of group) conflictIds.add(item.id);
    }
  }

  const enriched = notices.map((notice) => {
    const timing = evaluateNoticeTiming(notice, referenceIso);
    const replacedById = supersededBy.get(notice.id) || null;
    const isSuperseded = Boolean(replacedById);
    const isConflicting = conflictIds.has(notice.id);

    let effectiveStatus = timing.lifecycle;
    if (isSuperseded) effectiveStatus = 'superseded';
    else if (isConflicting) effectiveStatus = 'conflicting';

    return {
      ...notice,
      timing,
      replacedById,
      isSuperseded,
      isConflicting,
      effectiveStatus,
    };
  });

  const summary = enriched.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.effectiveStatus === 'active') acc.active += 1;
      if (item.effectiveStatus === 'expired') acc.expired += 1;
      if (item.effectiveStatus === 'superseded') acc.superseded += 1;
      if (item.effectiveStatus === 'conflicting') acc.conflicting += 1;
      if (item.effectiveStatus === 'expiry_unconfirmed') acc.incomplete += 1;
      if (item.effectiveStatus === 'unavailable') acc.unavailable += 1;
      if (item.timing.isStale && !item.isSuperseded) acc.stale += 1;
      return acc;
    },
    {
      total: 0,
      active: 0,
      expired: 0,
      superseded: 0,
      conflicting: 0,
      incomplete: 0,
      unavailable: 0,
      stale: 0,
    }
  );

  return { notices: enriched, summary };
}

/**
 * Evaluates emergency contact validity. Expired numbers are hidden so outdated
 * numbers are never dialed.
 */
export function evaluateContact(contact, referenceDate = DEFAULT_REFERENCE_DATE, maxAgeDays = FRESHNESS_WINDOWS_DAYS.emergency_contact) {
  const ageDays = calendarDaysBetween(contact.lastVerifiedDate, referenceDate);
  const isExpired =
    isValidIsoDate(contact.validUntil) &&
    isValidIsoDate(referenceDate) &&
    referenceDate > contact.validUntil;
  const isStale = ageDays === null || ageDays < 0 || ageDays > maxAgeDays;

  if (isExpired) {
    return {
      ...contact,
      status: 'expired',
      displayNumber: null,
      isExpired: true,
      isStale: true,
      ageDays,
      statusLabel: 'Expired — number hidden. Check official portal.',
    };
  }

  const hasVerifiedExpiry = isValidIsoDate(contact.validUntil);
  return {
    ...contact,
    status: hasVerifiedExpiry && !isStale ? 'within_validity' : 'unconfirmed',
    displayNumber: contact.number,
    isExpired: false,
    isStale,
    ageDays,
    statusLabel: hasVerifiedExpiry && !isStale
      ? `Within recorded validity (until ${contact.validUntil})`
      : isStale
        ? 'Verification overdue — confirm current number with authority'
        : 'Listed by authority — confirm live availability',
  };
}

/**
 * Evaluates freshness of an official source portal entry.
 */
export function evaluateSourceFreshness(
  source,
  referenceDate = DEFAULT_REFERENCE_DATE,
  maxAgeDays = FRESHNESS_WINDOWS_DAYS.official_source
) {
  const ageDays = calendarDaysBetween(source.lastVerifiedDate, referenceDate);
  const needsReview = ageDays === null || ageDays < 0 || ageDays > maxAgeDays;
  return {
    ...source,
    ageDays,
    needsReview,
    freshnessLabel: needsReview
      ? `Needs re-verification (${ageDays === null ? 'unknown age' : `${ageDays} days old`})`
      : `Verified ${ageDays} day${ageDays === 1 ? '' : 's'} ago`,
  };
}

/**
 * Filters enriched notices by state, category, status, search text, and supersession toggle.
 */
export function filterNotices(enrichedNotices = [], filters = {}) {
  const state = filters.state || 'all';
  const category = filters.category || 'all';
  const status = filters.status || 'all';
  const includeSuperseded = Boolean(filters.includeSuperseded);
  const query = sanitizePlainText(filters.search || '', { max: 120, multiline: false }).toLowerCase();

  return enrichedNotices.filter((item) => {
    if (!includeSuperseded && item.isSuperseded && status !== 'superseded') return false;
    if (state !== 'all' && item.state !== state) return false;
    if (category !== 'all' && item.category !== category) return false;
    if (status === 'stale') {
      if (!item.timing.isStale) return false;
    } else if (status !== 'all' && item.effectiveStatus !== status) {
      return false;
    }
    if (query) {
      const haystack = [
        item.title,
        item.plainSummary,
        item.state,
        item.district,
        item.harbourOrZone,
        item.issuingAuthority,
        item.referenceTag,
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
 * Resolves official authority routing, steps, documents, and sources for a citizen's
 * selected coastal state/UT, district, and situation.
 */
export function buildAuthorityRoute({ state, district = '', situation }) {
  const profile =
    STATE_PROFILES.find((p) => p.state === state) ||
    STATE_PROFILES.find((p) => !p.hasVerifiedStatePortal);
  const guide = SITUATION_GUIDES[situation] || SITUATION_GUIDES.weather_ocean_alert;

  const sourceIds = new Set(['incois', 'imd', 'sachet']);
  if (guide.usesEmergencyBanner) sourceIds.add('coast-guard-sar');
  if (profile.portalSourceId) sourceIds.add(profile.portalSourceId);
  if (profile.formsSourceId && situation === 'registration_licence_check') {
    sourceIds.add(profile.formsSourceId);
  }
  if (profile.ordersSourceId && situation === 'harbour_closure_enquiry') {
    sourceIds.add(profile.ordersSourceId);
  }

  const matchedSources = OFFICIAL_SOURCES.filter((s) => sourceIds.has(s.id));
  const matchedContacts = EMERGENCY_CONTACTS.map((c) => evaluateContact(c)).filter(
    (c) => !c.isExpired && (c.state === 'All India' || c.state === profile.state)
  );

  return {
    state: profile.state,
    coast: profile.coast,
    district: sanitizePlainText(district, { max: 80, multiline: false }) || 'Confirm local district/harbour',
    hasVerifiedStatePortal: profile.hasVerifiedStatePortal,
    variationNote: profile.variationNote,
    fisheriesAuthority: profile.fisheriesAuthority,
    harbourAuthority: profile.harbourAuthority,
    disasterAuthority: profile.disasterAuthority,
    situationTitle: guide.title,
    authorityRole: guide.authorityRole,
    steps: guide.steps,
    documents: guide.documents,
    usesEmergencyBanner: guide.usesEmergencyBanner,
    sources: matchedSources,
    contacts: matchedContacts,
    disclaimer:
      'Preparation guide only. Civic Help Setu does not submit applications, issue harbour clearance, verify eligibility, or generate weather/navigation warnings.',
  };
}

/**
 * Generates a privacy-safe, plain-text summary suitable for copying or printing.
 * Only masked references and redacted notes may be included.
 */
export function buildPrintableSummary({
  notices = [],
  contacts = [],
  route = null,
  savedLogs = [],
  referenceIso = DEFAULT_REFERENCE_ISO,
}) {
  const lines = [
    'CIVIC HELP SETU — COASTAL FISHER SAFETY REFERENCE SHEET',
    `Snapshot time: ${formatDateTimeIST(referenceIso)}`,
    'DISCLAIMER: Not an official weather/navigation warning or clearance. Does not submit applications or verify eligibility.',
    'Always confirm directly with IMD, INCOIS, NDMA SACHET, Port/Harbour & State Fisheries offices.',
    '',
  ];

  if (route) {
    lines.push('AUTHORITY ROUTE');
    lines.push(`- State / UT: ${route.state} (${route.coast})`);
    lines.push(`- District / Zone: ${route.district}`);
    lines.push(`- Situation: ${route.situationTitle}`);
    lines.push(`- Primary Authority Role: ${route.authorityRole}`);
    lines.push(`- Fisheries Dept: ${route.fisheriesAuthority}`);
    lines.push(`- Harbour Authority: ${route.harbourAuthority}`);
    lines.push(`- Disaster Authority: ${route.disasterAuthority}`);
    lines.push('');
  }

  lines.push('AUTHORIZED EMERGENCY CONTACTS (Confirm live availability)');
  for (const c of contacts) {
    if (c.isExpired || !c.displayNumber) {
      lines.push(`- ${c.label}: [HIDDEN — EXPIRED] | Source: ${c.sourceUrl}`);
    } else {
      lines.push(`- ${c.label}: ${c.displayNumber} (${c.state}) | Verified: ${c.lastVerifiedDate} | Source: ${c.sourceUrl}`);
    }
  }
  lines.push('');

  lines.push(`ALERTS & CLOSURES SHOWN (${notices.length} — Illustrative Sample Records)`);
  for (const n of notices.slice(0, 12)) {
    lines.push(
      `- [${n.effectiveStatus.toUpperCase()}] ${n.title} | ${n.state} / ${n.district} | Issued: ${formatDateTimeIST(n.issuedAt)} | Expires: ${formatDateTimeIST(n.expiresAt)} | Source: ${n.sourceUrl}`
    );
  }
  lines.push('');

  if (savedLogs.length > 0) {
    lines.push(`PERSONAL CHECK LOG (${savedLogs.length} — Local, Masked References Only)`);
    for (const log of savedLogs) {
      lines.push(
        `- ${log.checkedDate} | ${log.state} | ${log.situation} | Ref: ${log.maskedReference || 'None'} | Note: ${log.redactedNote || '—'}`
      );
    }
    lines.push('');
  }

  lines.push('OFFICIAL NATIONAL PORTALS');
  lines.push('- INCOIS: https://incois.gov.in/');
  lines.push('- IMD Mausam: https://mausam.imd.gov.in/');
  lines.push('- NDMA SACHET: https://sachet.ndma.gov.in/');
  return lines.join('\n');
}

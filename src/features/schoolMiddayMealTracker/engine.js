/**
 * @file engine.js
 * @description Pure domain logic for freshness/staleness evaluation, filtering,
 * state/district/department authority routing, official-vs-community separation,
 * duplicate detection, and privacy-safe printable summary building (#6490).
 */

import {
  COMPLAINT_CHANNELS,
  DEFAULT_AS_OF_DATE,
  FRESHNESS_WINDOWS_DAYS,
  STATE_DEPARTMENT_VARIATIONS,
} from './catalog.js';
import { maskReferenceCode, redactSensitiveText } from './privacy.js';
import { isValidIsoDate } from './schema.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toUtcMs(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Evaluates record freshness against tier-specific max-age windows.
 * Stale, missing, invalid, future-dated, conflicting, unavailable, or superseded
 * records can NEVER be presented as current verified data.
 */
export function evaluateRecordFreshness(record, asOfDate = DEFAULT_AS_OF_DATE) {
  const tier = record?.freshnessTier || 'statutory_rules';
  let maxAgeDays;
  switch (tier) {
    case 'portal_helpline':
      maxAgeDays = FRESHNESS_WINDOWS_DAYS.portal_helpline;
      break;
    case 'state_grievance_portal':
      maxAgeDays = FRESHNESS_WINDOWS_DAYS.state_grievance_portal;
      break;
    case 'menu_schedule_notice':
      maxAgeDays = FRESHNESS_WINDOWS_DAYS.menu_schedule_notice;
      break;
    case 'inspection_summary':
      maxAgeDays = FRESHNESS_WINDOWS_DAYS.inspection_summary;
      break;
    case 'food_safety_advisory':
      maxAgeDays = FRESHNESS_WINDOWS_DAYS.food_safety_advisory;
      break;
    default:
      maxAgeDays = FRESHNESS_WINDOWS_DAYS.statutory_rules;
  }

  const baseStatus = record?.verificationStatus || 'incomplete';
  const lastVerifiedAt = record?.lastVerifiedAt || null;

  if (!isValidIsoDate(lastVerifiedAt)) {
    return {
      effectiveStatus: baseStatus === 'unavailable' ? 'unavailable' : 'incomplete',
      ageDays: null,
      maxAgeDays,
      isStale: true,
      canPresentAsCurrentVerified: false,
      label: 'Missing or invalid verification date',
    };
  }

  if (!isValidIsoDate(asOfDate)) {
    return {
      effectiveStatus: baseStatus,
      ageDays: null,
      maxAgeDays,
      isStale: false,
      canPresentAsCurrentVerified: false,
      label: 'Reference clock unavailable',
    };
  }

  const ageDays = Math.floor((toUtcMs(asOfDate) - toUtcMs(lastVerifiedAt)) / MS_PER_DAY);

  if (ageDays < 0) {
    return {
      effectiveStatus: 'incomplete',
      ageDays,
      maxAgeDays,
      isStale: true,
      canPresentAsCurrentVerified: false,
      label: `Future verification date (${lastVerifiedAt}) — re-check required`,
    };
  }

  const expired = ageDays > maxAgeDays;
  const nonCurrentStatuses = new Set(['stale', 'conflicting', 'unavailable', 'superseded', 'incomplete', 'partial', 'unsupported']);
  const effectiveStatus =
    expired && baseStatus === 'verified' ? 'stale' : baseStatus;

  const canPresentAsCurrentVerified =
    !expired &&
    !nonCurrentStatuses.has(effectiveStatus) &&
    record?.dataKind !== 'illustrative_demo' &&
    record?.recordType !== 'community_observation';

  let label = `Verified ${ageDays} day${ageDays === 1 ? '' : 's'} ago (window: ${maxAgeDays}d)`;
  if (effectiveStatus === 'stale') {
    label = `Stale (${ageDays}d old; exceeds ${maxAgeDays}d window)`;
  } else if (effectiveStatus === 'unavailable') {
    label = 'Source currently unavailable — re-verify directly';
  } else if (effectiveStatus === 'conflicting') {
    label = 'Conflicting records preserved — unresolved';
  } else if (effectiveStatus === 'superseded') {
    label = 'Superseded by a newer version';
  } else if (effectiveStatus === 'incomplete') {
    label = 'Incomplete metadata (e.g. missing publication date)';
  } else if (effectiveStatus === 'partial') {
    label = `Partial verification (${ageDays}d ago — caveat applies)`;
  } else if (record?.dataKind === 'illustrative_demo') {
    label = `Sample demo (${ageDays}d old; illustrative only)`;
  }

  return {
    effectiveStatus,
    ageDays,
    maxAgeDays,
    isStale: expired || effectiveStatus === 'stale',
    canPresentAsCurrentVerified,
    label,
  };
}

/**
 * Checks if a verification status should be flagged when "only flagged" filter is active.
 */
export function isFlaggedStatus(status) {
  return ['stale', 'incomplete', 'conflicting', 'unavailable', 'partial', 'superseded'].includes(status);
}

/**
 * Filters records (menus, inspections, advisories, or sources) using unified
 * state, district, school, schoolType, department, status, flagged, and text query filters.
 */
export function filterRecords(records = [], filters = {}, asOfDate = DEFAULT_AS_OF_DATE) {
  const query = String(filters.query || '').trim().toLowerCase();
  const state = filters.state || 'all';
  const district = filters.district || 'all';
  const schoolId = filters.schoolId || 'all';
  const department = filters.department || 'all';
  const status = filters.status || 'all';
  const onlyFlagged = Boolean(filters.onlyFlagged);

  return records.filter((item) => {
    const freshness = evaluateRecordFreshness(item, asOfDate);

    if (state !== 'all' && item.state && item.state !== 'All-India / Central' && item.state !== state) {
      return false;
    }
    if (district !== 'all' && item.district && item.district !== district) {
      return false;
    }
    if (schoolId !== 'all' && item.schoolId && item.schoolId !== schoolId) {
      return false;
    }
    if (department !== 'all' && item.department && item.department !== department) {
      return false;
    }
    if (status !== 'all' && freshness.effectiveStatus !== status) {
      return false;
    }
    if (onlyFlagged && !isFlaggedStatus(freshness.effectiveStatus)) {
      return false;
    }
    if (query) {
      const haystack = [
        item.id,
        item.title,
        item.summary,
        item.prescribedItems,
        item.schoolReportedItems,
        item.substitutionNote,
        item.department,
        item.state,
        item.district,
        item.jurisdiction,
        item.sourceAuthority,
        item.authority,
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
 * Separates inspection summaries from unverified community observations so they
 * can never be mixed in the UI or summary exports.
 */
export function separateOfficialAndCommunity(records = []) {
  const officialRecords = [];
  const communityObservations = [];
  for (const r of records) {
    if (r.recordType === 'community_observation') {
      communityObservations.push(r);
    } else {
      officialRecords.push(r);
    }
  }
  return { officialRecords, communityObservations };
}

/**
 * Resolves state/department administrative variation and applicable official
 * complaint channels for a user's selected state, school type, and issue category.
 * Falls back cleanly for unlisted states without inventing URLs.
 */
export function resolveAuthorityRoute({
  state = 'All-India / Central',
  schoolType = 'government',
  categoryId = 'meal_not_served',
} = {}) {
  const variation =
    STATE_DEPARTMENT_VARIATIONS.find((v) => v.state === state) ||
    STATE_DEPARTMENT_VARIATIONS.find((v) => v.state === 'Other State / UT (Unlisted)');

  const hasStateSpecific = STATE_DEPARTMENT_VARIATIONS.some(
    (v) => v.state === state && v.state !== 'Other State / UT (Unlisted)',
  );

  const schemeWarning =
    schoolType === 'private_unaided'
      ? 'Private unaided schools are generally outside PM POSHAN. Food hygiene and safety concerns on campus still fall under FSSAI Eat Right School / Food Safety Connect (1800-11-2100).'
      : null;

  const urgentWarning =
    categoryId === 'food_contamination'
      ? 'If any child shows acute illness symptoms after a meal, call 112 or 108 immediately before completing any online form.'
      : null;

  const matchedChannels = COMPLAINT_CHANNELS.filter((ch) => {
    const stateMatch =
      ch.applicableStates.includes('All-India / Central') ||
      (state && ch.applicableStates.includes(state));
    const categoryMatch = ch.issueCategories.includes(categoryId);
    return stateMatch && categoryMatch;
  });

  const fallbackNote =
    !hasStateSpecific && state && state !== 'All-India / Central'
      ? `No verified state-specific portal URL is bundled for "${state}". Falling back to Central PM POSHAN, FSSAI, and CPGRAMS guidance without inventing a state URL.`
      : null;

  return {
    variation,
    hasStateSpecific,
    schemeWarning,
    urgentWarning,
    fallbackNote,
    channels: matchedChannels,
  };
}

/**
 * Checks whether a new complaint draft closely duplicates an existing local draft
 * on the same state, category, observed date, and school label.
 */
export function findDuplicateDraft(draft, existingDrafts = []) {
  const key = (d) =>
    [
      String(d.state || '').trim().toLowerCase(),
      String(d.categoryId || '').trim().toLowerCase(),
      String(d.observedDate || '').trim(),
      String(d.schoolLabel || '').trim().toLowerCase(),
    ].join('|');
  const candidateKey = key(draft);
  if (!draft.observedDate) return null;
  return existingDrafts.find((item) => key(item) === candidateKey) || null;
}

/**
 * Compares prescribed menu items vs school-reported served items for one record.
 * Never invents a violation; conflicting items stay visibly flagged as unresolved.
 */
export function compareMenuAlignment(menu) {
  if (!menu) return { outcome: 'unknown', label: 'No menu record' };
  const prescribed = String(menu.prescribedItems || '').trim().toLowerCase();
  const reported = String(menu.schoolReportedItems || '').trim().toLowerCase();

  if (menu.verificationStatus === 'unavailable') {
    return { outcome: 'unavailable', label: 'Official source unavailable' };
  }
  if (menu.verificationStatus === 'superseded') {
    return { outcome: 'superseded', label: 'Archived / superseded cycle' };
  }
  if (!prescribed || !reported || reported.includes('not updated') || reported.includes('not accessible')) {
    return { outcome: 'incomplete', label: 'Incomplete comparison — confirm locally' };
  }
  if (menu.verificationStatus === 'conflicting' || prescribed !== reported) {
    return { outcome: 'differs', label: 'Differs from printed menu — unresolved (check substitution slip)' };
  }
  return { outcome: 'aligned', label: 'Reported matching prescribed sample menu' };
}

/**
 * Builds a plain-text, redacted, privacy-safe summary suitable for copying or printing.
 * Always marks the draft as unverified and never claims government submission.
 */
export function buildPrintableSummary(draft = {}, routeInfo = null) {
  const safeSummary = redactSensitiveText(draft.summary || '').text;
  const safeEvidence = redactSensitiveText(draft.evidenceNote || '').text;
  const safeSchool = redactSensitiveText(draft.schoolLabel || '').text;
  const maskedRef = draft.maskedReference || maskReferenceCode(draft.referenceCode || '');

  const lines = [
    'GOVERNMENT SCHOOL MIDDAY MEAL — PRIVACY-SAFE OBSERVATION SUMMARY',
    'STATUS: LOCAL UNVERIFIED DRAFT — NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY',
    '----------------------------------------------------------------',
    `State / UT: ${draft.state || 'Not specified'}`,
    `District / Block: ${draft.district || 'Not specified'}`,
    `School Label: ${safeSchool || 'Not specified'}`,
    `School Type: ${draft.schoolType || 'Not specified'}`,
    `Category: ${draft.categoryId || 'Not specified'}`,
    `Observed Date: ${draft.observedDate || 'Not specified'}`,
    `Meal Session: ${draft.mealSession || 'Midday Meal (Noon)'}`,
    `Masked Official Reference: ${maskedRef || 'None entered'}`,
    '',
    'Factual Summary (redacted for student privacy):',
    safeSummary || '(none)',
    '',
    'Evidence / Notes (no student names or faces):',
    safeEvidence || '(none)',
  ];

  if (routeInfo?.variation) {
    lines.push('', `Recommended Local Escalation Chain: ${routeInfo.variation.localChain}`);
  }
  if (routeInfo?.channels?.length) {
    lines.push('', 'Verified Official Channels to Contact Directly:');
    for (const ch of routeInfo.channels) {
      lines.push(`- ${ch.tier}: ${ch.title} — ${ch.url}${ch.helpline ? ` (Helpline: ${ch.helpline})` : ''}`);
    }
  }
  lines.push(
    '',
    'Privacy Reminder: Do not attach student names, roll numbers, faces, or medical records when sharing externally.',
  );
  return lines.join('\n');
}

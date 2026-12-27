/**
 * @file engine.js
 * @description Pure domain logic for freshness/staleness detection, ward filtering,
 * strict separation of official findings vs. unverified citizen reports, recurring
 * ward/corridor tracking, authority routing, and redacted draft summary generation.
 */

import {
  AGING_AFTER_DAYS,
  COMPLAINT_CHANNELS,
  DEFAULT_AS_OF_DATE,
  JURISDICTION_TIERS,
  OFFICIAL_SOURCE_REFERENCES,
  RECORD_CATEGORIES,
  STALE_AFTER_DAYS,
} from './catalog.js';
import { redactDraftObject, safeHttpUrl } from './privacy.js';
import { isValidIsoDate } from './schema.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function diffDays(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const fromMs = new Date(`${fromIso}T00:00:00Z`).getTime();
  const toMs = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.floor((toMs - fromMs) / MS_PER_DAY);
}

/**
 * Evaluates freshness and status for an official source or ward record.
 * Unverified citizen reports ALWAYS resolve to `effectiveStatus: 'unverified'`
 * and `isOfficialFinding: false`.
 */
export function evaluateRecordFreshness(record, asOfDate = DEFAULT_AS_OF_DATE) {
  const safeAsOf = isValidIsoDate(asOfDate) ? asOfDate : DEFAULT_AS_OF_DATE;

  if (!record || typeof record !== 'object') {
    return {
      effectiveStatus: 'unavailable',
      ageDays: null,
      isStale: false,
      isAging: false,
      isUnavailable: true,
      isSuperseded: false,
      isRevoked: false,
      isCitizenUnverified: false,
      isOfficialFinding: false,
      reason: 'Record data missing.',
    };
  }

  if (record.recordCategory === 'citizen_report') {
    return {
      effectiveStatus: 'unverified',
      ageDays: diffDays(record.publishedAt, safeAsOf),
      isStale: false,
      isAging: false,
      isUnavailable: false,
      isSuperseded: false,
      isRevoked: false,
      isCitizenUnverified: true,
      isOfficialFinding: false,
      reason: 'Unverified citizen observation — never treated as an official finding.',
    };
  }

  const baseStatus = record.verificationStatus || 'incomplete';
  const ageDays = diffDays(record.lastVerifiedAt, safeAsOf);
  const categoryMeta = RECORD_CATEGORIES[String(record.recordCategory || '').toUpperCase()];
  const isOfficialFinding = Boolean(categoryMeta?.isOfficialFinding) && baseStatus !== 'revoked';

  if (baseStatus === 'revoked') {
    return {
      effectiveStatus: 'revoked',
      ageDays,
      isStale: false,
      isAging: false,
      isUnavailable: false,
      isSuperseded: false,
      isRevoked: true,
      isCitizenUnverified: false,
      isOfficialFinding: false,
      reason: record.revokedAt
        ? `Withdrawn on ${record.revokedAt}; do not rely on this direction.`
        : 'Withdrawn by issuing authority.',
    };
  }

  if (baseStatus === 'superseded') {
    return {
      effectiveStatus: 'superseded',
      ageDays,
      isStale: false,
      isAging: false,
      isUnavailable: false,
      isSuperseded: true,
      isRevoked: false,
      isCitizenUnverified: false,
      isOfficialFinding: false,
      reason: 'Replaced by a newer version or statutory notification.',
    };
  }

  if (baseStatus === 'unavailable') {
    return {
      effectiveStatus: 'unavailable',
      ageDays,
      isStale: false,
      isAging: false,
      isUnavailable: true,
      isSuperseded: false,
      isRevoked: false,
      isCitizenUnverified: false,
      isOfficialFinding: false,
      reason: 'Source link was unreachable or unpublished at last check.',
    };
  }

  if (baseStatus === 'conflicting') {
    return {
      effectiveStatus: 'conflicting',
      ageDays,
      isStale: ageDays !== null && ageDays > STALE_AFTER_DAYS,
      isAging: ageDays !== null && ageDays > AGING_AFTER_DAYS,
      isUnavailable: false,
      isSuperseded: false,
      isRevoked: false,
      isCitizenUnverified: false,
      isOfficialFinding,
      reason: 'Overlapping notices or records disagree; confirm directly with the authority.',
    };
  }

  if (baseStatus === 'incomplete' || !isValidIsoDate(record.lastVerifiedAt)) {
    return {
      effectiveStatus: 'incomplete',
      ageDays,
      isStale: ageDays !== null && ageDays > STALE_AFTER_DAYS,
      isAging: false,
      isUnavailable: false,
      isSuperseded: false,
      isRevoked: false,
      isCitizenUnverified: false,
      isOfficialFinding: false,
      reason: 'Missing verification date, publication date, or supporting disclosure details.',
    };
  }

  if (ageDays !== null && ageDays > STALE_AFTER_DAYS) {
    return {
      effectiveStatus: 'stale',
      ageDays,
      isStale: true,
      isAging: false,
      isUnavailable: false,
      isSuperseded: false,
      isRevoked: false,
      isCitizenUnverified: false,
      isOfficialFinding,
      reason: `Last verified ${ageDays} days ago (exceeds ${STALE_AFTER_DAYS}-day window).`,
    };
  }

  const isAging = ageDays !== null && ageDays > AGING_AFTER_DAYS;
  return {
    effectiveStatus: 'verified',
    ageDays,
    isStale: false,
    isAging,
    isUnavailable: false,
    isSuperseded: false,
    isRevoked: false,
    isCitizenUnverified: false,
    isOfficialFinding,
    reason: isAging
      ? `Verified ${ageDays} days ago (approaching 180-day review window).`
      : ageDays !== null && ageDays >= 0
        ? `Verified ${ageDays} day${ageDays === 1 ? '' : 's'} ago.`
        : 'Verification date is ahead of the selected reference date.',
  };
}

/**
 * Strictly separates official records (notices, inspections, corrective actions)
 * from unverified citizen reports.
 */
export function splitOfficialAndCitizenRecords(records = []) {
  const officialRecords = [];
  const citizenRecords = [];

  for (const record of records) {
    if (!record) continue;
    if (record.recordCategory === 'citizen_report') {
      citizenRecords.push({ ...record, isOfficialFinding: false });
    } else {
      officialRecords.push(record);
    }
  }

  return { officialRecords, citizenRecords };
}

/**
 * Filters ward records across query, state, district, department, category,
 * and effective verification status.
 */
export function filterWardRecords(records = [], filters = {}, asOfDate = DEFAULT_AS_OF_DATE) {
  const query = String(filters.query || '').trim().toLowerCase();
  const state = filters.state || 'all';
  const district = filters.district || 'all';
  const department = filters.department || 'all';
  const recordCategory = filters.recordCategory || 'all';
  const verificationStatus = filters.verificationStatus || 'all';

  return records
    .map((record) => ({
      ...record,
      freshness: evaluateRecordFreshness(record, asOfDate),
    }))
    .filter((record) => {
      if (state !== 'all' && record.state !== state) return false;
      if (district !== 'all' && record.district !== district) return false;
      if (department !== 'all' && record.department !== department) return false;
      if (recordCategory !== 'all' && record.recordCategory !== recordCategory) return false;
      if (verificationStatus !== 'all' && record.freshness.effectiveStatus !== verificationStatus) {
        return false;
      }
      if (query) {
        const haystack = [
          record.title,
          record.summary,
          record.ward,
          record.corridor,
          record.district,
          record.authorityName,
          record.notes,
          record.linkedIssueKey,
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
 * Computes summary counts while keeping citizen reports strictly separated
 * from official records.
 */
export function summarizeMonitorMetrics(records = [], asOfDate = DEFAULT_AS_OF_DATE) {
  let siteNotices = 0;
  let officialInspections = 0;
  let correctiveActions = 0;
  let unverifiedCitizenReports = 0;
  let staleOrFlagged = 0;

  for (const record of records) {
    if (!record) continue;
    const freshness = record.freshness || evaluateRecordFreshness(record, asOfDate);

    if (record.recordCategory === 'site_notice') siteNotices += 1;
    else if (record.recordCategory === 'inspection_record') officialInspections += 1;
    else if (record.recordCategory === 'corrective_action') correctiveActions += 1;
    else if (record.recordCategory === 'citizen_report') unverifiedCitizenReports += 1;

    if (
      freshness.effectiveStatus === 'stale' ||
      freshness.effectiveStatus === 'unavailable' ||
      freshness.effectiveStatus === 'conflicting' ||
      freshness.effectiveStatus === 'incomplete'
    ) {
      staleOrFlagged += 1;
    }
  }

  return {
    total: records.length,
    siteNotices,
    officialInspections,
    correctiveActions,
    unverifiedCitizenReports,
    staleOrFlagged,
  };
}

/**
 * Groups records by `linkedIssueKey` so recurring issues along the same ward
 * corridor are visible alongside published corrective actions — without ever
 * promoting repeated citizen reports into official findings.
 */
export function buildRecurringIssueGroups(records = [], asOfDate = DEFAULT_AS_OF_DATE) {
  const byKey = new Map();

  for (const record of records) {
    if (!record) continue;
    const key = record.linkedIssueKey || `${record.state}-${record.ward}-${record.corridor}`;
    const freshness = record.freshness || evaluateRecordFreshness(record, asOfDate);

    if (!byKey.has(key)) {
      byKey.set(key, {
        issueKey: key,
        state: record.state,
        district: record.district,
        ward: record.ward,
        corridor: record.corridor,
        officialNotices: [],
        officialInspections: [],
        correctiveActions: [],
        unverifiedCitizenReports: [],
        hasOfficialInspection: false,
        hasPublishedAction: false,
        isRecurringCitizenPattern: false,
        confirmedViolation: false,
      });
    }

    const group = byKey.get(key);
    const enriched = { ...record, freshness };

    if (record.recordCategory === 'site_notice') {
      group.officialNotices.push(enriched);
    } else if (record.recordCategory === 'inspection_record') {
      group.officialInspections.push(enriched);
      if (!freshness.isUnavailable && !freshness.isRevoked && !freshness.isSuperseded) {
        group.hasOfficialInspection = true;
      }
    } else if (record.recordCategory === 'corrective_action') {
      group.correctiveActions.push(enriched);
      if (record.actionStatus === 'reported_completed') {
        group.hasPublishedAction = true;
      }
    } else if (record.recordCategory === 'citizen_report') {
      group.unverifiedCitizenReports.push({ ...enriched, isOfficialFinding: false });
    }
  }

  return Array.from(byKey.values())
    .map((group) => ({
      ...group,
      isRecurringCitizenPattern: group.unverifiedCitizenReports.length >= 2,
      // Even multiple citizen reports NEVER confirm a violation
      confirmedViolation: false,
    }))
    .sort((a, b) => {
      const aTotal =
        a.officialInspections.length +
        a.correctiveActions.length +
        a.officialNotices.length +
        a.unverifiedCitizenReports.length;
      const bTotal =
        b.officialInspections.length +
        b.correctiveActions.length +
        b.officialNotices.length +
        b.unverifiedCitizenReports.length;
      return bTotal - aTotal;
    });
}

/**
 * Resolves applicable public complaint channels for the selected state,
 * district, and department, hydrating each with its official source link and
 * freshness status. Always falls back to state SPCB / CPGRAMS escalation options
 * when district-specific coverage is absent.
 */
export function resolveComplaintChannels(
  { state = 'DL', district = 'ALL', department = 'all' } = {},
  sources = OFFICIAL_SOURCE_REFERENCES,
  asOfDate = DEFAULT_AS_OF_DATE,
) {
  const sourceById = new Map(sources.map((src) => [src.id, src]));

  const matched = COMPLAINT_CHANNELS.filter((channel) => {
    const stateMatch = channel.state === state || channel.state === 'ALL';
    if (!stateMatch) return false;
    if (district && district !== 'ALL' && district !== 'all') {
      if (channel.district !== 'ALL' && channel.district !== district) return false;
    }
    if (department && department !== 'all' && channel.department !== department) {
      // Always keep national escalation option visible if no exact department match is requested elsewhere
      return false;
    }
    return true;
  });

  // If filtering by department produced no exact local match, show state + national fallbacks
  const finalList =
    matched.length > 0
      ? matched
      : COMPLAINT_CHANNELS.filter(
          (channel) => channel.state === state || channel.department === 'national_grievance',
        );

  return finalList.map((channel) => {
    const source = sourceById.get(channel.sourceId) || null;
    const freshness = source ? evaluateRecordFreshness(source, asOfDate) : null;
    return {
      ...channel,
      sourceUrl: source ? safeHttpUrl(source.url) : '',
      sourceTitle: source ? source.title : 'Unavailable source reference',
      sourceLastVerifiedAt: source ? source.lastVerifiedAt : null,
      freshness,
      isFallbackMatch: matched.length === 0,
    };
  });
}

/**
 * Groups official source references by jurisdiction tier with freshness attached.
 */
export function groupSourcesByTier(
  sources = OFFICIAL_SOURCE_REFERENCES,
  asOfDate = DEFAULT_AS_OF_DATE,
) {
  return JURISDICTION_TIERS.map((tier) => ({
    ...tier,
    sources: sources
      .filter((src) => src.jurisdictionTier === tier.id)
      .map((src) => ({
        ...src,
        safeUrl: safeHttpUrl(src.url),
        freshness: evaluateRecordFreshness(src, asOfDate),
      })),
  })).filter((group) => group.sources.length > 0);
}

/**
 * Builds a privacy-safe plain-text preparation summary for printing or pasting
 * manually into an official municipal/SPCB grievance portal.
 */
export function buildPrintableDraftSummary(rawDraft, matchedChannels = []) {
  const { draft, redactedFields } = redactDraftObject(rawDraft);
  const channelNames =
    matchedChannels.length > 0
      ? matchedChannels.map((c) => `- ${c.authorityName} (${c.sourceUrl || 'confirm URL'})`).join('\n')
      : '- Confirm the active ward/SPCB grievance portal directly.';

  const lines = [
    'LOCAL PREPARATION DRAFT — NOT SUBMITTED TO ANY GOVERNMENT PORTAL',
    'STATUS: Unverified citizen observation draft (not an official inspection finding)',
    '',
    `State / UT: ${draft.state || 'Not selected'}`,
    `District / City: ${draft.district || 'Not specified'}`,
    `Target Department: ${draft.department || 'Not specified'}`,
    `Ward / Corridor / Landmark: ${draft.wardOrCorridor || 'Not provided'}`,
    `Observation Date: ${draft.observedDate || 'Not provided'}`,
    '',
    'Factual Observation:',
    draft.observationSummary || 'No observation entered.',
    '',
    draft.userReferenceNote ? `User Reference Note (redacted): ${draft.userReferenceNote}` : '',
    draft.priorComplaintNote ? `Prior Follow-up Note (redacted): ${draft.priorComplaintNote}` : '',
    draft.externalUrl ? `Reference URL (query/fragment stripped): ${draft.externalUrl}` : '',
    '',
    'Suggested Official Channels to Verify & Submit Directly:',
    channelNames,
  ].filter((line) => line !== undefined);

  if (redactedFields.length > 0) {
    lines.push('', `Privacy redaction applied to fields: ${redactedFields.join(', ')}`);
  }

  return {
    text: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    redactedFields,
    draft,
  };
}

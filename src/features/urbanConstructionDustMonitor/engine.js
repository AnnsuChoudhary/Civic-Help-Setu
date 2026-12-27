/**
 * @file engine.js
 * @description Pure domain logic for freshness/staleness evaluation, conflict/supersession
 * detection, recurring-issue clustering (strictly separating unverified citizen reports
 * from official records), state/department authority routing, and redacted printable summaries.
 */

import {
  AUTHORITY_CHANNELS,
  DEFAULT_STALE_AFTER_DAYS,
  DUST_CONTROL_MEASURES,
  ISSUE_TYPE_OPTIONS,
  OFFICIAL_SOURCE_REFERENCES,
} from './catalog.js';
import { redactFreeText, safeOfficialHref } from './privacy.js';
import {
  FRESHNESS_STATUSES,
  isValidIsoDate,
  RECORD_CLASSES,
} from './schema.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Returns the whole-day UTC difference `(toIso - fromIso)`, or `null` if either date is invalid.
 */
export function daysBetweenIso(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

const SOURCE_MAP = new Map(
  OFFICIAL_SOURCE_REFERENCES.map((src) => [src.id, src]),
);

export function getSourceById(sourceId) {
  if (!sourceId) return null;
  return SOURCE_MAP.get(sourceId) || null;
}

/**
 * Evaluates freshness, revocation, supersession, conflict, completeness, and
 * availability status of a ward record or official source reference.
 */
export function evaluateRecordFreshness(record, asOfDate) {
  if (!record || typeof record !== 'object') {
    return {
      status: FRESHNESS_STATUSES.UNAVAILABLE,
      ageDays: null,
      isAttentionRequired: true,
      warning: 'Record unavailable. Verify directly on the official authority portal.',
    };
  }

  if (record.sourceAvailable === false) {
    return {
      status: FRESHNESS_STATUSES.UNAVAILABLE,
      ageDays: null,
      isAttentionRequired: true,
      warning: 'Linked official document or status feed is unavailable. Verify directly with the local authority.',
    };
  }

  if (record.revokedDate && isValidIsoDate(record.revokedDate)) {
    if (!isValidIsoDate(asOfDate) || asOfDate >= record.revokedDate) {
      return {
        status: FRESHNESS_STATUSES.REVOKED,
        ageDays: daysBetweenIso(record.lastVerifiedAt, asOfDate),
        isAttentionRequired: true,
        warning: `Revoked or historical as of ${record.revokedDate}. Do not treat as an active restriction.`,
      };
    }
  }

  if (record.supersededById) {
    return {
      status: FRESHNESS_STATUSES.SUPERSEDED,
      ageDays: daysBetweenIso(record.lastVerifiedAt, asOfDate),
      isAttentionRequired: true,
      warning: 'Superseded by a newer version. Review the latest notice version instead.',
    };
  }

  if (record.conflictGroupId) {
    return {
      status: FRESHNESS_STATUSES.CONFLICTING,
      ageDays: daysBetweenIso(record.lastVerifiedAt, asOfDate),
      isAttentionRequired: true,
      warning: 'Conflicting records published for this corridor. Verify current status directly with the issuing ward office.',
    };
  }

  const verifiedAt = record.lastVerifiedAt;
  if (!isValidIsoDate(verifiedAt) || !isValidIsoDate(asOfDate)) {
    return {
      status: FRESHNESS_STATUSES.INCOMPLETE,
      ageDays: null,
      isAttentionRequired: true,
      warning: 'Missing or invalid verification date. Treat as unconfirmed and verify directly with the authority.',
    };
  }

  if (record.effectiveDate && isValidIsoDate(record.effectiveDate) && asOfDate < record.effectiveDate) {
    return {
      status: FRESHNESS_STATUSES.EFFECTIVE_LATER,
      ageDays: daysBetweenIso(verifiedAt, asOfDate),
      isAttentionRequired: false,
      warning: `Published with future effective date ${record.effectiveDate}. Confirm applicability on or after that date.`,
    };
  }

  const ageDays = daysBetweenIso(verifiedAt, asOfDate);
  const maxAge = Number.isFinite(record.maxAgeDays) && record.maxAgeDays > 0
    ? record.maxAgeDays
    : DEFAULT_STALE_AFTER_DAYS;

  if (ageDays !== null && ageDays > maxAge) {
    return {
      status: FRESHNESS_STATUSES.STALE,
      ageDays,
      isAttentionRequired: true,
      warning: `Last verified ${ageDays} days ago (threshold ${maxAge} days). Re-verify on the official portal.`,
    };
  }

  return {
    status: FRESHNESS_STATUSES.VERIFIED,
    ageDays,
    isAttentionRequired: false,
    warning: '',
  };
}

/**
 * Returns true if the record belongs to an official published class
 * (notice, official inspection, or corrective action) rather than a citizen report.
 */
export function isOfficialRecordClass(recordClass) {
  return (
    recordClass === RECORD_CLASSES.OFFICIAL_INSPECTION
    || recordClass === RECORD_CLASSES.SITE_NOTICE
    || recordClass === RECORD_CLASSES.CORRECTIVE_ACTION
  );
}

/**
 * Filters ward records across state, ward, recordClass, freshness status, and text query.
 */
export function filterWardRecords(records, filters, asOfDate) {
  const safeList = Array.isArray(records) ? records : [];
  const state = filters?.state || 'all';
  const ward = filters?.ward || 'all';
  const recordClass = filters?.recordClass || 'all';
  const freshness = filters?.freshness || 'all';
  const query = String(filters?.query || '').trim().toLowerCase();

  return safeList
    .map((record) => ({
      record,
      freshness: evaluateRecordFreshness(record, asOfDate),
      source: getSourceById(record.sourceId),
    }))
    .filter(({ record, freshness: evaluated }) => {
      if (state !== 'all' && record.stateId !== state) return false;
      if (ward !== 'all' && record.wardLabel !== ward) return false;
      if (recordClass !== 'all' && record.recordClass !== recordClass) return false;
      if (freshness !== 'all' && evaluated.status !== freshness) return false;
      if (query) {
        const haystack = [
          record.title,
          record.summary,
          record.wardLabel,
          record.corridorLabel,
          record.districtLabel,
          record.authorityLabel,
          record.issueType,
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
 * Computes summary health counts while keeping official records and unverified
 * citizen reports strictly separated.
 */
export function summarizeWardHealth(records, asOfDate) {
  const safeList = Array.isArray(records) ? records : [];
  let officialCount = 0;
  let citizenReportCount = 0;
  let attentionCount = 0;
  const statusCounts = {};

  for (const record of safeList) {
    if (isOfficialRecordClass(record.recordClass)) {
      officialCount += 1;
    } else if (record.recordClass === RECORD_CLASSES.CITIZEN_REPORT) {
      citizenReportCount += 1;
    }
    const evaluated = evaluateRecordFreshness(record, asOfDate);
    statusCounts[evaluated.status] = (statusCounts[evaluated.status] || 0) + 1;
    if (evaluated.isAttentionRequired) attentionCount += 1;
  }

  return {
    total: safeList.length,
    officialCount,
    citizenReportCount,
    attentionCount,
    statusCounts,
  };
}

/**
 * Groups recurring corridor issues and published corrective actions.
 * INVARIANT: Citizen reports are counted ONLY under `unverifiedCitizenReportCount`
 * and NEVER increment official finding or violation counts.
 */
export function groupRecurringIssues(records, asOfDate) {
  const safeList = Array.isArray(records) ? records : [];
  const groups = new Map();

  for (const record of safeList) {
    const key = record.corridorKey || `${record.stateId}:${record.wardLabel}`;
    if (!groups.has(key)) {
      groups.set(key, {
        corridorKey: key,
        stateId: record.stateId,
        districtLabel: record.districtLabel,
        wardLabel: record.wardLabel,
        corridorLabel: record.corridorLabel,
        issueTypes: new Set(),
        officialInspectionCount: 0,
        siteNoticeCount: 0,
        correctiveActionCount: 0,
        unverifiedCitizenReportCount: 0,
        hasConflictingOfficialRecords: false,
        hasUnavailableSource: false,
        correctiveActions: [],
        latestOfficialDate: null,
        latestCitizenDate: null,
        records: [],
      });
    }

    const bucket = groups.get(key);
    if (record.issueType) bucket.issueTypes.add(record.issueType);
    const freshness = evaluateRecordFreshness(record, asOfDate);

    if (freshness.status === FRESHNESS_STATUSES.CONFLICTING) {
      bucket.hasConflictingOfficialRecords = true;
    }
    if (freshness.status === FRESHNESS_STATUSES.UNAVAILABLE) {
      bucket.hasUnavailableSource = true;
    }

    const recordDate = record.publishedDate || record.observedDate || null;

    if (record.recordClass === RECORD_CLASSES.CITIZEN_REPORT) {
      bucket.unverifiedCitizenReportCount += 1;
      if (recordDate && (!bucket.latestCitizenDate || recordDate > bucket.latestCitizenDate)) {
        bucket.latestCitizenDate = recordDate;
      }
    } else if (record.recordClass === RECORD_CLASSES.OFFICIAL_INSPECTION) {
      bucket.officialInspectionCount += 1;
      if (recordDate && (!bucket.latestOfficialDate || recordDate > bucket.latestOfficialDate)) {
        bucket.latestOfficialDate = recordDate;
      }
    } else if (record.recordClass === RECORD_CLASSES.SITE_NOTICE) {
      bucket.siteNoticeCount += 1;
      if (recordDate && (!bucket.latestOfficialDate || recordDate > bucket.latestOfficialDate)) {
        bucket.latestOfficialDate = recordDate;
      }
    } else if (record.recordClass === RECORD_CLASSES.CORRECTIVE_ACTION) {
      bucket.correctiveActionCount += 1;
      bucket.correctiveActions.push({
        id: record.id,
        title: record.title,
        status: record.correctiveActionStatus || 'status_unavailable',
        publishedActionDueDate: record.publishedActionDueDate || null,
        freshnessStatus: freshness.status,
        warning: freshness.warning,
        sourceUrl: safeOfficialHref(getSourceById(record.sourceId)?.url || ''),
      });
      if (recordDate && (!bucket.latestOfficialDate || recordDate > bucket.latestOfficialDate)) {
        bucket.latestOfficialDate = recordDate;
      }
    }

    bucket.records.push({
      id: record.id,
      recordClass: record.recordClass,
      title: record.title,
      version: record.version || null,
      supersededById: record.supersededById || null,
      freshnessStatus: freshness.status,
    });
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      issueTypes: Array.from(group.issueTypes),
      officialRecordTotal:
        group.officialInspectionCount + group.siteNoticeCount + group.correctiveActionCount,
      isRecurringCitizenPattern: group.unverifiedCitizenReportCount >= 2,
      officialFindingDeclared: false,
      patternNote:
        group.unverifiedCitizenReportCount >= 2
          ? 'Repeated unverified citizen reports logged on this corridor. This is NOT an official violation finding; verify against published inspection records.'
          : group.officialInspectionCount > 0 || group.siteNoticeCount > 0
            ? 'Official sample record present — always confirm current status on the linked authority portal.'
            : 'Single unverified report only; no official finding recorded.',
    }))
    .sort((a, b) => {
      const scoreA = a.officialRecordTotal * 2 + a.unverifiedCitizenReportCount;
      const scoreB = b.officialRecordTotal * 2 + b.unverifiedCitizenReportCount;
      return scoreB - scoreA;
    });
}

/**
 * Finds applicable authorities, steps, documents, and dust-control measures for the
 * chosen state, department role, and dust issue category. Falls back explicitly to
 * national baseline channels (CPCB + CPGRAMS) when a state/role combination is unlisted.
 */
export function findAuthoritiesAndMeasures({
  stateId = 'DL',
  departmentRole = 'all',
  issueType = 'all',
  asOfDate,
}) {
  const issueMeta = ISSUE_TYPE_OPTIONS.find((item) => item.id === issueType) || null;
  const preferredRoles =
    departmentRole !== 'all'
      ? [departmentRole]
      : issueMeta
        ? issueMeta.primaryDepartments
        : [];

  let matchedAuthorities = AUTHORITY_CHANNELS.filter((entry) => entry.stateId === stateId);
  if (preferredRoles.length > 0) {
    const roleFiltered = matchedAuthorities.filter((entry) => preferredRoles.includes(entry.departmentRole));
    if (roleFiltered.length > 0) {
      matchedAuthorities = roleFiltered;
    }
  }

  let usedFallback = false;
  if (matchedAuthorities.length === 0 || stateId === 'OTHER') {
    usedFallback = true;
    const nationalFallbacks = AUTHORITY_CHANNELS.filter((entry) => entry.stateId === 'OTHER');
    const seen = new Set(matchedAuthorities.map((item) => item.id));
    for (const fallback of nationalFallbacks) {
      if (!seen.has(fallback.id)) matchedAuthorities.push(fallback);
    }
  }

  const enrichedAuthorities = matchedAuthorities.map((entry) => {
    const source = getSourceById(entry.sourceId);
    const freshness = source ? evaluateRecordFreshness(source, asOfDate) : null;
    return {
      ...entry,
      sourceUrl: safeOfficialHref(source?.url || ''),
      sourceTitle: source?.title || 'Official portal',
      lastVerifiedAt: source?.lastVerifiedAt || null,
      freshness,
    };
  });

  const applicableMeasures = DUST_CONTROL_MEASURES
    .filter((measure) => measure.stateId === 'OTHER' || measure.stateId === stateId)
    .map((measure) => {
      const source = getSourceById(measure.sourceId);
      const freshness = source ? evaluateRecordFreshness(source, asOfDate) : null;
      return {
        ...measure,
        sourceUrl: safeOfficialHref(source?.url || ''),
        sourceTitle: source?.title || 'Official source',
        lastVerifiedAt: source?.lastVerifiedAt || null,
        freshness,
      };
    });

  return {
    authorities: enrichedAuthorities,
    measures: applicableMeasures,
    usedFallback,
  };
}

/**
 * Generates a privacy-safe, plain-text printable summary suitable for offline
 * reference or preparing a complaint on an official government portal.
 */
export function buildPrintableSummary({
  records = [],
  localNotes = [],
  asOfDate = '',
  stateFilter = 'all',
}) {
  const lines = [
    'URBAN CONSTRUCTION DUST MITIGATION & ROADSIDE COMPLIANCE MONITOR (#6481)',
    'READ-ONLY CIVIC REFERENCE — NOT A GOVERNMENT FILING OR OFFICIAL FINDING',
    `Freshness check date: ${isValidIsoDate(asOfDate) ? asOfDate : 'unconfirmed'}`,
    `State filter: ${stateFilter}`,
    '',
    '=== SUMMARY ===',
  ];

  const health = summarizeWardHealth(records, asOfDate);
  lines.push(`Published official sample records: ${health.officialCount}`);
  lines.push(`Unverified citizen report samples: ${health.citizenReportCount}`);
  lines.push(`Attention required (stale/revoked/superseded/conflicting/unavailable/incomplete): ${health.attentionCount}`);
  lines.push('');

  if (localNotes.length > 0) {
    lines.push('=== LOCAL UNVERIFIED NOTES (REDACTED, NOT SUBMITTED) ===');
    for (const note of localNotes) {
      lines.push(
        `- [${note.observedDate}] ${redactFreeText(note.wardLabel, 80)} | ${redactFreeText(note.corridorLabel, 120)} | ${note.issueType} | Ref: ${note.maskedRefCode || 'none'}`,
      );
      lines.push(`  Note: ${redactFreeText(note.summary, 400)}`);
    }
    lines.push('');
  }

  lines.push('=== REMINDER ===');
  lines.push('Verify all active rules, notices, and complaint status links directly on official .gov.in or .nic.in portals.');
  return lines.join('\n');
}

/**
 * @file engine.js
 * @description Pure domain logic for freshness/staleness evaluation, authority
 * resolution, filtering, side-by-side comparison, duplicate detection, and
 * printable redacted report summaries (#6492).
 */

import {
  DEFAULT_AS_OF_DATE,
  JURISDICTION_AUTHORITIES,
  MAX_COMPARISON_ITEMS,
  OFFICIAL_SOURCE_REFERENCES,
  REPORT_CATEGORIES,
  STALE_THRESHOLD_DAYS,
  VERIFICATION_STATUSES,
} from './catalog.js';
import { sanitizeReportDraft } from './privacy.js';
import { isValidIsoDate } from './schema.js';

function toUtcMs(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Calculates age in days and whether a source/record date is stale (>180 days).
 */
export function evaluateFreshness(lastVerifiedAt, asOfDate = DEFAULT_AS_OF_DATE, thresholdDays = STALE_THRESHOLD_DAYS) {
  if (!isValidIsoDate(lastVerifiedAt) || !isValidIsoDate(asOfDate)) {
    return { valid: false, ageDays: null, isStale: true, label: 'Verification date missing or invalid' };
  }
  const ageDays = Math.max(0, Math.floor((toUtcMs(asOfDate) - toUtcMs(lastVerifiedAt)) / 86400000));
  const isStale = ageDays > thresholdDays;
  return {
    valid: true,
    ageDays,
    isStale,
    label: isStale
      ? `Stale (${ageDays} days old — re-verify on official portal)`
      : `Checked ${ageDays} days ago`,
  };
}

/**
 * Computes effective display status taking staleness, unavailability, and
 * superseding records into account.
 */
export function getEffectiveStatus(record, asOfDate = DEFAULT_AS_OF_DATE) {
  if (!record) return 'unavailable';
  if (record.sourceAvailable === false || record.verificationStatus === 'unavailable') return 'unavailable';
  if (record.verificationStatus === 'superseded') return 'superseded';
  if (record.verificationStatus === 'conflicting') return 'conflicting';
  if (record.verificationStatus === 'incomplete') return 'incomplete';
  const freshness = evaluateFreshness(record.lastVerifiedAt, asOfDate);
  if (freshness.isStale) return 'stale';
  return record.verificationStatus || 'verified';
}

export function getStatusMeta(statusId) {
  return (
    VERIFICATION_STATUSES.find((s) => s.id === statusId) || {
      id: 'unavailable',
      label: 'Source Unavailable',
      glyph: '×',
    }
  );
}

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCE_REFERENCES.find((s) => s.id === sourceId) || null;
}

export function getCategoryLabel(categoryId) {
  return REPORT_CATEGORIES.find((c) => c.id === categoryId)?.label || 'General discrepancy';
}

/**
 * Computes total sanctioned seats only when both units and seatsPerUnit are valid integers.
 */
export function computeSanctionedSeats(record) {
  if (
    !record ||
    !Number.isInteger(record.affiliatedUnits) ||
    !Number.isInteger(record.seatsPerUnit)
  ) {
    return null;
  }
  return record.affiliatedUnits * record.seatsPerUnit;
}

/**
 * Computes workshop equipment disclosure percentage, or null if undisclosed/unavailable.
 */
export function computeEquipmentRatio(workshopEquipment) {
  if (!workshopEquipment) return null;
  const { essentialItemsReported, essentialItemsRequired } = workshopEquipment;
  if (
    !Number.isInteger(essentialItemsReported) ||
    !Number.isInteger(essentialItemsRequired) ||
    essentialItemsRequired <= 0
  ) {
    return null;
  }
  return Math.round((essentialItemsReported / essentialItemsRequired) * 100);
}

/**
 * Resolves applicable national + state authorities for a selected state/filter.
 */
export function resolveAuthoritiesForState(stateName = '') {
  const normalized = stateName.trim().toLowerCase();
  const national = JURISDICTION_AUTHORITIES.filter((a) => a.tier === 'national');
  const stateMatches = normalized
    ? JURISDICTION_AUTHORITIES.filter(
        (a) => a.tier === 'state' && a.state.toLowerCase() === normalized,
      )
    : JURISDICTION_AUTHORITIES.filter((a) => a.tier === 'state');
  return { national, state: stateMatches };
}

/**
 * Filters ITI records by search query, state, district, management, affiliation
 * body, effective status, and whether superseded legacy rows should be hidden.
 */
export function filterItiRecords(records = [], filters = {}, asOfDate = DEFAULT_AS_OF_DATE) {
  const q = (filters.search || '').trim().toLowerCase();
  const state = filters.state || 'all';
  const district = filters.district || 'all';
  const management = filters.managementType || 'all';
  const affiliation = filters.affiliationBody || 'all';
  const status = filters.status || 'all';
  const includeSuperseded = Boolean(filters.includeSuperseded);

  return records.filter((rec) => {
    const effStatus = getEffectiveStatus(rec, asOfDate);
    if (!includeSuperseded && effStatus === 'superseded' && status !== 'superseded') {
      return false;
    }
    if (state !== 'all' && rec.state !== state) return false;
    if (district !== 'all' && rec.district !== district) return false;
    if (management !== 'all' && rec.managementType !== management) return false;
    if (affiliation !== 'all' && rec.affiliationBody !== affiliation) return false;
    if (status !== 'all' && effStatus !== status) return false;
    if (q) {
      const haystack = [
        rec.instituteName,
        rec.instituteCode,
        rec.tradeName,
        rec.state,
        rec.district,
        rec.department,
        rec.affiliationOrderRef,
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
 * Builds normalized comparison rows for up to MAX_COMPARISON_ITEMS records.
 */
export function buildComparisonMatrix(records = [], selectedIds = [], asOfDate = DEFAULT_AS_OF_DATE) {
  const uniqueIds = Array.from(new Set(selectedIds)).slice(0, MAX_COMPARISON_ITEMS);
  return uniqueIds
    .map((id) => records.find((r) => r.id === id))
    .filter(Boolean)
    .map((rec) => {
      const effectiveStatus = getEffectiveStatus(rec, asOfDate);
      const freshness = evaluateFreshness(rec.lastVerifiedAt, asOfDate);
      const primarySource = getSourceById(rec.sourceId);
      const stateSource = getSourceById(rec.stateSourceId);
      return {
        id: rec.id,
        instituteName: rec.instituteName,
        instituteCode: rec.instituteCode,
        state: rec.state,
        district: rec.district,
        tradeName: rec.tradeName,
        managementType: rec.managementType,
        affiliationBody: rec.affiliationBody,
        affiliatedUnits: rec.affiliatedUnits,
        sanctionedSeats: computeSanctionedSeats(rec),
        equipmentRatio: computeEquipmentRatio(rec.workshopEquipment),
        equipmentStatus: rec.workshopEquipment?.disclosureStatus || 'not_disclosed',
        apprenticeshipSeats: rec.apprenticeship?.publishedSeats ?? null,
        apprenticeshipStatus: rec.apprenticeship?.postingStatus || 'none_published',
        effectiveStatus,
        statusMeta: getStatusMeta(effectiveStatus),
        freshness,
        lastVerifiedAt: rec.lastVerifiedAt,
        primarySourceUrl: primarySource?.url || '',
        stateSourceUrl: stateSource?.url || '',
        conflictNote: rec.conflictNote || '',
      };
    });
}

/**
 * Summarizes counts of stale, conflicting, incomplete, and unavailable records
 * so the UI can prominently warn citizens when upstream data cannot be trusted
 * without manual re-verification.
 */
export function summarizeDataHealth(records = [], asOfDate = DEFAULT_AS_OF_DATE) {
  const counts = {
    totalActive: 0,
    verified: 0,
    stale: 0,
    incomplete: 0,
    conflicting: 0,
    unavailable: 0,
    superseded: 0,
  };
  for (const rec of records) {
    const eff = getEffectiveStatus(rec, asOfDate);
    counts[eff] = (counts[eff] || 0) + 1;
    if (eff !== 'superseded') counts.totalActive += 1;
  }
  return counts;
}

/**
 * Checks whether a new report draft looks like a duplicate of an existing report
 * for the same ITI record and discrepancy category.
 */
export function detectDuplicateReport(draft, existingReports = []) {
  if (!draft?.recordId || !draft?.categoryId) return [];
  return existingReports.filter(
    (r) => r.recordId === draft.recordId && r.categoryId === draft.categoryId,
  );
}

/**
 * Builds a plain-text, redacted summary suitable for printing or pasting into
 * an official grievance portal (never sends anything automatically).
 */
export function buildPrintableReportSummary(draft, record, asOfDate = DEFAULT_AS_OF_DATE) {
  const { draft: safeDraft, redactedKinds } = sanitizeReportDraft(draft);
  const stateAuth = record
    ? resolveAuthoritiesForState(record.state).state[0]
    : null;
  const lines = [
    'Civic Help Setu — Unverified Local Discrepancy Draft (NOT an official filing)',
    `Generated on: ${asOfDate}`,
    `Institute: ${record ? `${record.instituteName} (${record.instituteCode})` : safeDraft.instituteCode || 'Unspecified'}`,
    `Jurisdiction: ${record ? `${record.district}, ${record.state}` : 'Unspecified'}`,
    `Trade: ${record ? record.tradeName : 'Unspecified'}`,
    `Category: ${getCategoryLabel(safeDraft.categoryId)}`,
    `Observed on: ${safeDraft.observedAt || 'Not provided'}`,
    `Summary: ${safeDraft.summary || 'None'}`,
    `Evidence noted: ${safeDraft.evidenceDescription || 'None'}`,
    `Public reference note: ${safeDraft.referenceNote || 'None'}`,
    `Status: Not submitted — use official escalation channels below.`,
  ];
  if (stateAuth) {
    lines.push(`State authority: ${stateAuth.department} (${stateAuth.primaryUrl})`);
  }
  lines.push('Central DGT affiliation portal: https://affiliation-dgt.skillindiadigital.gov.in');
  lines.push('CPGRAMS (Central grievances): https://pgportal.gov.in');
  if (redactedKinds.length > 0) {
    lines.push(`Privacy notice: Auto-redacted fields — ${redactedKinds.join(', ')}.`);
  }
  return lines.join('\n');
}

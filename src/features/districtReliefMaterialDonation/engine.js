/**
 * Pure domain logic for the District Relief Material Donation Acceptance and
 * Inventory Disclosure Portal (#6489).
 *
 * All functions are deterministic and side-effect free so edge cases (stale,
 * unavailable, conflicting, incomplete, superseded, negative stock balance,
 * fraud flag escalation) are thoroughly unit-testable.
 */

import {
  INVENTORY_STALE_DAYS,
  POLICY_STALE_DAYS,
  PORTAL_REFERENCE_DATE,
} from './catalog.js';
import { maskReceiptReference, redactCitizenText, safeOfficialUrl } from './privacy.js';
import { isValidIsoDate } from './schema.js';

const MS_PER_DAY = 86_400_000;

/**
 * Whole days elapsed between an ISO date string and referenceDate.
 * Returns null if either date is invalid.
 */
export function daysSince(isoDate, referenceDate = PORTAL_REFERENCE_DATE) {
  if (!isValidIsoDate(isoDate) || !isValidIsoDate(referenceDate)) return null;
  const start = new Date(`${isoDate}T00:00:00Z`).getTime();
  const end = new Date(`${referenceDate}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((end - start) / MS_PER_DAY));
}

/**
 * Evaluates freshness of a source, collection point, or inventory record.
 */
export function evaluateFreshness(
  entry,
  {
    referenceDate = PORTAL_REFERENCE_DATE,
    maxAgeDays = POLICY_STALE_DAYS,
  } = {},
) {
  if (!entry) {
    return { status: 'unavailable', ageDays: null, isStale: true, label: 'Source unavailable' };
  }
  if (entry.verificationStatus === 'unavailable') {
    return {
      status: 'unavailable',
      ageDays: daysSince(entry.lastVerifiedAt, referenceDate),
      isStale: true,
      label: 'Unavailable — verify on official portal',
    };
  }
  if (entry.verificationStatus === 'superseded') {
    return {
      status: 'superseded',
      ageDays: daysSince(entry.lastVerifiedAt, referenceDate),
      isStale: true,
      label: 'Superseded by newer notice',
    };
  }
  if (entry.verificationStatus === 'conflicting') {
    return {
      status: 'conflicting',
      ageDays: daysSince(entry.lastVerifiedAt, referenceDate),
      isStale: true,
      label: 'Conflicting notices — confirm locally',
    };
  }
  if (entry.verificationStatus === 'incomplete') {
    return {
      status: 'incomplete',
      ageDays: daysSince(entry.lastVerifiedAt, referenceDate),
      isStale: true,
      label: 'Incomplete record',
    };
  }

  const ageDays = daysSince(entry.lastVerifiedAt, referenceDate);
  if (ageDays === null) {
    return {
      status: 'incomplete',
      ageDays: null,
      isStale: true,
      label: 'Missing verification date',
    };
  }

  const isStale = entry.verificationStatus === 'stale' || ageDays > maxAgeDays;
  return {
    status: isStale ? 'stale' : 'verified',
    ageDays,
    isStale,
    label: isStale ? `Stale (${ageDays}d old)` : `Verified (${ageDays}d ago)`,
  };
}

export function getSourceById(sources, sourceId) {
  return sources.find((s) => s.id === sourceId) || null;
}

export function extractFilterOptions(jurisdictions, collectionPoints) {
  const states = new Set(['All States']);
  const districts = new Set(['All Districts']);
  const departments = new Set(['All Departments']);

  for (const item of [...jurisdictions, ...collectionPoints]) {
    if (item.state && item.state !== 'All India') states.add(item.state);
    if (item.district && item.district !== 'All Districts') districts.add(item.district);
    if (item.department && item.department !== 'Disaster Management') {
      departments.add(item.department);
    }
  }

  return {
    states: [...states],
    districts: [...districts],
    departments: [...departments],
  };
}

export function matchesFilters(record, filters = {}) {
  const {
    state = 'All States',
    district = 'All Districts',
    department = 'All Departments',
    query = '',
    includeSuperseded = false,
  } = filters;

  if (!includeSuperseded && record.verificationStatus === 'superseded') return false;
  if (state !== 'All States' && record.state !== state && record.state !== 'All India') {
    return false;
  }
  if (
    district !== 'All Districts' &&
    record.district !== district &&
    record.district !== 'All Districts'
  ) {
    return false;
  }
  if (
    department !== 'All Departments' &&
    record.department !== department &&
    record.department !== 'Disaster Management'
  ) {
    return false;
  }
  const needle = String(query || '').trim().toLowerCase();
  if (needle) {
    const haystack = [
      record.name,
      record.itemName,
      record.itemCategory,
      record.authorityName,
      record.leadAuthority,
      record.state,
      record.district,
      record.department,
      record.addressNote,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

export function identifyAuthority(jurisdictions, filters = {}) {
  const matches = jurisdictions.filter((j) => matchesFilters(j, filters));
  if (matches.length === 1) return matches[0];
  return matches.find((j) => j.district === filters.district) || matches[0] || null;
}

/**
 * Computes balance, gap, reconciliation health, and freshness for an inventory entry.
 * Mirrors reconciliation rule: Depot Balance = Received - Dispatched.
 */
export function computeInventoryMetrics(entry, referenceDate = PORTAL_REFERENCE_DATE) {
  const received = Number(entry?.receivedQty ?? 0);
  const dispatched = Number(entry?.dispatchedQty ?? 0);
  const target = Number(entry?.targetQty ?? 0);
  const depotBalance = received - dispatched;
  const remainingNeed = Math.max(0, target - received);
  const fulfillmentPct = target > 0 ? Math.min(100, Math.round((received / target) * 100)) : 0;
  const auditFlag = depotBalance < 0 ? 'DEFICIT_AUDIT_REQUIRED' : 'RECONCILED_HEALTHY';
  const freshness = evaluateFreshness(entry, {
    referenceDate,
    maxAgeDays: INVENTORY_STALE_DAYS,
  });

  return {
    depotBalance,
    remainingNeed,
    fulfillmentPct,
    auditFlag,
    freshness,
  };
}

export function summarizeInventory(entries, referenceDate = PORTAL_REFERENCE_DATE) {
  const computed = entries.map((e) => ({ entry: e, metrics: computeInventoryMetrics(e, referenceDate) }));
  return {
    totalEntries: entries.length,
    urgentCount: entries.filter((e) => e.priority === 'urgent').length,
    staleCount: computed.filter((c) => c.metrics.freshness.isStale).length,
    deficitAuditCount: computed.filter((c) => c.metrics.auditFlag === 'DEFICIT_AUDIT_REQUIRED').length,
    totalRemainingUnits: computed.reduce((sum, c) => sum + c.metrics.remainingNeed, 0),
  };
}

/**
 * Checks whether a selected material category is accepted at a collection point.
 */
export function checkMaterialCompatibility(point, materialSpec) {
  if (!point || !materialSpec) {
    return { status: 'unknown', message: 'Select both a collection point and a material category.' };
  }
  if (point.verificationStatus === 'unavailable') {
    return {
      status: 'unavailable',
      message: 'This collection point feed is currently unavailable. Confirm on the official portal.',
    };
  }
  if (materialSpec.status === 'not_accepted') {
    return {
      status: 'not_accepted',
      message: `Generally not accepted: ${materialSpec.reasonPlainLanguage}`,
    };
  }
  if (point.restrictedCategories?.includes(materialSpec.id)) {
    return {
      status: 'restricted',
      message: `Restricted at this collection point: ${materialSpec.reasonPlainLanguage}`,
    };
  }
  if (point.acceptedCategories?.includes(materialSpec.id)) {
    return {
      status: 'accepted',
      message: `Listed as accepted in sample directory. Follow rule: ${materialSpec.packagingRule}`,
    };
  }
  return {
    status: 'confirm',
    message: 'Not explicitly listed for this point — confirm directly with the official district desk before traveling.',
  };
}

/**
 * Evaluates selected anti-fraud red flags and returns actionable guidance.
 */
export function assessFraudRisk(redFlags, selectedIds = []) {
  const selected = redFlags.filter((flag) => selectedIds.includes(flag.id));
  const highCount = selected.filter((flag) => flag.severity === 'high').length;
  const mediumCount = selected.filter((flag) => flag.severity === 'medium').length;

  let riskLevel = 'low';
  let headline = 'No red flags ticked — still verify the official .gov.in / SDMA notice before donating.';
  if (highCount > 0) {
    riskLevel = 'high';
    headline = 'High fraud risk detected — pause immediately and do not send money or hand over supplies.';
  } else if (mediumCount > 0) {
    riskLevel = 'medium';
    headline = 'Caution advised — independently confirm this drive on an official government portal.';
  }

  return {
    riskLevel,
    highCount,
    mediumCount,
    headline,
    triggeredFlags: selected,
  };
}

/**
 * Builds a privacy-safe, redacted printable summary string for local citizen preparation.
 * Explicitly disclaims any official submission, authentication, or eligibility check.
 */
export function buildPrintablePrepSummary({
  draft,
  authority,
  collectionPoint,
  materialSpec,
  source,
  referenceDate = PORTAL_REFERENCE_DATE,
}) {
  const safeNotes = redactCitizenText(draft?.notes || '', { max: 500, multiline: true });
  const maskedRef = maskReceiptReference(draft?.receiptRef || '');
  const officialUrl = safeOfficialUrl(source?.sourceUrl || '');
  const lines = [
    'DISTRICT RELIEF MATERIAL DONATION — LOCAL PREPARATION SHEET',
    'Notice: Civic Help Setu is an independent civic-information platform.',
    'This sheet is NOT an official government receipt, application submission, or eligibility certificate.',
    `Prepared on (reference date): ${referenceDate}`,
    '',
    `State / District: ${draft?.state || 'Not selected'} / ${draft?.district || 'Not selected'}`,
    `Responsible Authority: ${authority?.leadAuthority || 'Confirm on official state SDMA portal'}`,
    `Selected Collection Point: ${collectionPoint?.name || 'None selected'} (${collectionPoint?.verificationStatus || 'unverified'})`,
    `Material Category: ${materialSpec?.category || 'Not selected'} (${materialSpec?.status || 'check rules'})`,
    `Estimated Units: ${draft?.estimatedUnits || '0'}`,
    `Packaging Rule: ${materialSpec?.packagingRule || 'Confirm directly with district counter.'}`,
    `Expiry Rule: ${materialSpec?.expiryRule || 'Check item label.'}`,
  ];

  if (maskedRef) {
    lines.push(`Personal Receipt/Challan Reference (masked): ${maskedRef}`);
  }
  if (safeNotes) {
    lines.push(`Redacted Local Notes: ${safeNotes}`);
  }
  if (officialUrl) {
    lines.push(`Official Source to Re-verify: ${officialUrl} (last verified ${source?.lastVerifiedAt || 'unknown'})`);
  }
  lines.push('');
  lines.push('Reminder: Never share OTPs, Aadhaar photos, or send funds to personal UPI handles.');
  return lines.join('\n');
}

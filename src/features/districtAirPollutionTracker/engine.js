/**
 * @file engine.js
 * @description Pure domain logic for freshness/staleness evaluation, filtering,
 * data-health metrics, state/district/department authority routing, and redacted
 * printable complaint summaries.
 */

import {
  CATALOG_REVIEW_DATE,
  COMPLAINT_TIMELINE_STAGES,
  DISCLOSURE_STATUS_META,
  POLLUTION_CATEGORIES,
  STALE_THRESHOLD_DAYS,
  STATE_AUTHORITY_DIRECTORY,
} from './catalog.js';
import { isValidIsoDate } from './schema.js';
import { redactComplaintDraft, safeHttpUrl } from './privacy.js';

function parseUtcMs(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Computes age in whole days between `verifiedDate` and `referenceDate`.
 * Returns `null` if either date is invalid.
 */
export function daysSince(verifiedDate, referenceDate = CATALOG_REVIEW_DATE) {
  if (!isValidIsoDate(verifiedDate) || !isValidIsoDate(referenceDate)) return null;
  return Math.floor((parseUtcMs(referenceDate) - parseUtcMs(verifiedDate)) / 86400000);
}

/**
 * Evaluates effective freshness/status for a disclosure record.
 * - Preserves explicit `unavailable`, `conflicting`, `incomplete`, `superseded`, and `pending_disclosure` states.
 * - Flags `verified` records older than `STALE_THRESHOLD_DAYS` (180d) as `stale`.
 * - Flags records with missing/invalid `lastVerifiedAt` as `incomplete`.
 * - Flags records whose `lastVerifiedAt` is in the future relative to `referenceDate` as `incomplete`.
 */
export function evaluateRecordFreshness(record, referenceDate = CATALOG_REVIEW_DATE) {
  if (!record || typeof record !== 'object') {
    return { effectiveStatus: 'incomplete', ageDays: null, isStale: false, needsReview: true };
  }

  const age = daysSince(record.lastVerifiedAt, referenceDate);

  if (record.status === 'unavailable' || !safeHttpUrl(record.sourceUrl)) {
    if (record.status === 'unavailable') {
      return { effectiveStatus: 'unavailable', ageDays: age, isStale: age !== null && age > STALE_THRESHOLD_DAYS, needsReview: true };
    }
  }

  if (['superseded', 'conflicting', 'incomplete'].includes(record.status)) {
    return { effectiveStatus: record.status, ageDays: age, isStale: age !== null && age > STALE_THRESHOLD_DAYS, needsReview: record.status !== 'superseded' };
  }

  if (age === null || age < 0) {
    return { effectiveStatus: 'incomplete', ageDays: age, isStale: false, needsReview: true };
  }

  if (age > STALE_THRESHOLD_DAYS) {
    return { effectiveStatus: 'stale', ageDays: age, isStale: true, needsReview: true };
  }

  if (record.status === 'pending_disclosure') {
    return { effectiveStatus: 'pending_disclosure', ageDays: age, isStale: false, needsReview: false };
  }

  return { effectiveStatus: 'verified', ageDays: age, isStale: false, needsReview: false };
}

/**
 * Enriches records with computed freshness metadata and status label object.
 */
export function enrichDisclosureRecords(records = [], referenceDate = CATALOG_REVIEW_DATE) {
  return records.map((record) => {
    const freshness = evaluateRecordFreshness(record, referenceDate);
    return {
      ...record,
      ...freshness,
      statusMeta: DISCLOSURE_STATUS_META[freshness.effectiveStatus] || DISCLOSURE_STATUS_META.incomplete,
    };
  });
}

/**
 * Computes summary health metrics over enriched disclosure records.
 */
export function computeHealthSummary(records = []) {
  const counts = {
    total: records.length,
    fresh: 0,
    pending: 0,
    stale: 0,
    unavailable: 0,
    attention: 0,
    superseded: 0,
  };

  for (const r of records) {
    switch (r.effectiveStatus) {
      case 'verified':
        counts.fresh += 1;
        break;
      case 'pending_disclosure':
        counts.pending += 1;
        break;
      case 'stale':
        counts.stale += 1;
        counts.attention += 1;
        break;
      case 'unavailable':
        counts.unavailable += 1;
        counts.attention += 1;
        break;
      case 'conflicting':
      case 'incomplete':
        counts.attention += 1;
        break;
      case 'superseded':
        counts.superseded += 1;
        break;
      default:
        counts.attention += 1;
        break;
    }
  }

  return counts;
}

/**
 * Filters enriched disclosure records across state, district, category,
 * authority tier, effective status, and free-text query.
 */
export function filterDisclosureRecords(records = [], filters = {}) {
  const query = String(filters.query || '').trim().toLowerCase();
  return records.filter((record) => {
    if (filters.state && filters.state !== 'all' && record.state !== filters.state) return false;
    if (filters.district && filters.district !== 'all' && record.district !== filters.district) return false;
    if (filters.category && filters.category !== 'all' && record.category !== filters.category) return false;
    if (filters.tier && filters.tier !== 'all' && record.authorityTier !== filters.tier) return false;
    if (filters.status && filters.status !== 'all' && record.effectiveStatus !== filters.status) return false;

    if (query) {
      const haystack = [
        record.unitCode,
        record.sector,
        record.state,
        record.district,
        record.industrialArea,
        record.authorityName,
        record.actionOutcome,
        record.actionSummary,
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
 * Returns sorted unique list of districts for a given state (or all states).
 */
export function getDistrictOptions(records = [], state = 'all') {
  const set = new Set();
  for (const r of records) {
    if (state === 'all' || r.state === state) {
      if (r.district) set.add(r.district);
    }
  }
  for (const entry of STATE_AUTHORITY_DIRECTORY) {
    if (state === 'all' || entry.state === state) {
      for (const d of entry.districts || []) set.add(d);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

/**
 * Determines whether a state/district falls within CAQM NCR jurisdiction.
 */
export function isNcrJurisdiction(stateEntry, district = '') {
  if (!stateEntry || !stateEntry.ncrApplicable) return false;
  if (!Array.isArray(stateEntry.ncrDistricts) || stateEntry.ncrDistricts.length === 0) {
    return true;
  }
  if (!district) return false;
  return stateEntry.ncrDistricts.some(
    (d) => d.toLowerCase() === String(district).trim().toLowerCase(),
  );
}

/**
 * Recommends the primary authority, regional/national escalation bodies,
 * department variation note, and emergency flag for a given complaint context.
 */
export function resolveAuthorityRoute({
  state = 'Maharashtra',
  district = '',
  category = 'stack_smoke',
  noPriorResponse = false,
} = {}) {
  const stateEntry =
    STATE_AUTHORITY_DIRECTORY.find((item) => item.state === state) || null;
  const categoryMeta =
    POLLUTION_CATEGORIES.find((item) => item.id === category) ||
    POLLUTION_CATEGORIES[0];

  const inNcr = isNcrJurisdiction(stateEntry, district);
  const emergency = Boolean(categoryMeta.emergency);

  const steps = [];

  if (emergency) {
    steps.push({
      order: 0,
      role: 'Immediate Safety Action',
      authority: 'Emergency Services (Dial 112) & District Disaster/Medical Help',
      reason: 'Acute chemical odour or suspected gas release can pose immediate health danger. Evacuate/move upwind first; online filing is secondary.',
      url: '',
      tier: 'district',
    });
  }

  if (stateEntry) {
    steps.push({
      order: 1,
      role: category === 'open_waste_burning' ? 'Primary Local + SPCB Escalation' : 'Primary Regulator',
      authority: `${stateEntry.boardName} (${stateEntry.boardCode})`,
      reason:
        category === 'open_waste_burning'
          ? 'Municipal/estate body handles immediate waste burning; copy the SPCB Regional Office for recurring industrial waste combustion.'
          : 'Primary statutory authority under the Air Act, 1981 for industrial consents, stack inspections, and closure notices.',
      url: stateEntry.url,
      tier: 'state',
    });
  } else {
    steps.push({
      order: 1,
      role: 'Primary Regulator',
      authority: 'Respective State Pollution Control Board / Pollution Control Committee (SPCB/PCC)',
      reason: 'For states/UTs not listed in the quick directory, route via CPCB state-board links or your district administration.',
      url: 'https://cpcb.gov.in/',
      tier: 'state',
    });
  }

  if (inNcr) {
    steps.push({
      order: 2,
      role: 'Regional Airshed Override (NCR)',
      authority: 'Commission for Air Quality Management (CAQM)',
      reason: `${district || state} falls in Delhi NCR/adjoining areas where CAQM GRAP restrictions and approved industrial fuel orders also apply.`,
      url: 'https://caqm.nic.in/',
      tier: 'regional_authority',
    });
  }

  if (category === 'ocems_disclosure_gap' || noPriorResponse) {
    steps.push({
      order: 3,
      role: 'National Escalation / Oversight',
      authority: 'Central Pollution Control Board (CPCB) & CPGRAMS',
      reason: noPriorResponse
        ? 'Use national grievance escalation when a prior state/district complaint shows no inspection or action-taken disclosure.'
        : 'OCEMS and non-attainment city compliance frameworks are coordinated jointly with CPCB.',
      url: noPriorResponse ? 'https://pgportal.gov.in/' : 'https://cpcb.gov.in/',
      tier: 'national',
    });
  }

  steps.push({
    order: 4,
    role: 'Judicial / Formal Environmental Remedy',
    authority: 'National Green Tribunal (NGT)',
    reason: 'For substantial unresolved violations affecting community health, consult legal aid regarding formal NGT proceedings.',
    url: 'https://greentribunal.gov.in/',
    tier: 'national',
  });

  return {
    stateEntry,
    categoryMeta,
    inNcr,
    emergency,
    primaryAuthority: stateEntry
      ? `${stateEntry.boardName} (${stateEntry.boardCode})`
      : 'State SPCB/PCC (via CPCB directory)',
    departmentVariation:
      stateEntry?.departmentVariation ||
      'Coordination typically spans the SPCB/PCC Regional Office, District Magistrate/SDM, and the local municipal or industrial estate authority.',
    requiredDocsHint:
      stateEntry?.requiredDocsHint ||
      'Observation date/time, safe public landmark, emission description, and optional metadata-stripped exterior photo.',
    disclosureChannel:
      stateEntry?.disclosureChannel ||
      'Check your SPCB/PCC official portal and CPCB PRANA/OCEMS dashboards.',
    steps,
  };
}

/**
 * Returns timeline stages enriched with active/completed flags for a record.
 */
export function getTimelineProgress(stageId) {
  const activeIdx = COMPLAINT_TIMELINE_STAGES.findIndex((s) => s.id === stageId);
  const idx = activeIdx >= 0 ? activeIdx : 0;
  return COMPLAINT_TIMELINE_STAGES.map((stage, i) => ({
    ...stage,
    state: i < idx ? 'completed' : i === idx ? 'current' : 'upcoming',
  }));
}

/**
 * Generates a plain-text, redacted, printable summary of a local complaint draft.
 * Never claims the draft was submitted to any government body.
 */
export function buildRedactedDraftSummary(draft = {}) {
  const { draft: clean, redactedFields } = redactComplaintDraft(draft);
  const route = resolveAuthorityRoute({
    state: clean.state,
    district: clean.district,
    category: clean.category,
    noPriorResponse: Boolean(clean.noPriorResponse),
  });

  const lines = [
    'LOCAL INDUSTRIAL AIR POLLUTION COMPLAINT NOTE (NOT SUBMITTED)',
    '===============================================================',
    'Status: local_draft_unverified (Not sent to any government portal)',
    `Prepared from official directory review date: ${CATALOG_REVIEW_DATE}`,
    `Complainant identity: ${clean.complainantLabel || 'Anonymous / Withheld locally'}`,
    `State / District: ${clean.state || 'Not set'} / ${clean.district || 'Not set'}`,
    `NCR / CAQM applicable: ${route.inNcr ? 'Yes (verify active GRAP orders)' : 'No'}`,
    `Pollution category: ${route.categoryMeta?.label || clean.category || 'Not set'}`,
    `Observed date: ${clean.observedDate || 'Not set'} (${clean.timeWindow || 'time not specified'})`,
    `Public landmark / area: ${clean.landmarkNote || 'Not provided'}`,
    `Unit / estate hint: ${clean.unitHint || 'Unknown / not visible from public road'}`,
    `Suggested primary regulator: ${route.primaryAuthority}`,
    `Official portal reference: ${route.stateEntry?.url || 'https://cpcb.gov.in/'}`,
    '',
    'Observation Summary (Redacted):',
    clean.observationSummary || 'None entered.',
    '',
    'Evidence Safety & Metadata Notes:',
    clean.evidenceNote || 'Observed from safe public space; strip EXIF/home GPS before sharing publicly.',
    `Prior complaint ref (redacted if entered): ${clean.priorComplaintRef || 'None'}`,
    redactedFields.length > 0
      ? `Privacy redactions applied to fields: ${redactedFields.join(', ')}`
      : 'Privacy check: No additional sensitive patterns detected in text fields.',
    '',
    'REMINDER: Submit directly on the official SPCB/PCC, SAMEER, CAQM, or CPGRAMS portal.',
  ];

  return lines.join('\n');
}

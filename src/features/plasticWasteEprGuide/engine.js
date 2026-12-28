/**
 * @file engine.js
 * @description Pure domain logic for freshness/staleness detection, record
 * filtering, state/footprint authority routing, data-health summaries, and
 * privacy-redacted verification note generation (#6479).
 */

import {
  DEFAULT_AS_OF_DATE,
  OFFICIAL_SOURCE_REFERENCES,
  STALE_AFTER_DAYS,
  STATE_OPTIONS,
} from './catalog.js';
import { redactDraftObject, redactEprText, safeHttpUrl } from './privacy.js';
import { isValidIsoDate } from './schema.js';

const MS_PER_DAY = 86_400_000;

export function daysBetweenIso(fromIso, toIso = DEFAULT_AS_OF_DATE) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const fromMs = new Date(`${fromIso}T00:00:00Z`).getTime();
  const toMs = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.floor((toMs - fromMs) / MS_PER_DAY);
}

/**
 * Evaluates record freshness against `asOfDate` and detects missing/invalid URLs.
 */
export function evaluateRecordFreshness(
  record,
  asOfDate = DEFAULT_AS_OF_DATE,
  staleAfterDays = STALE_AFTER_DAYS,
) {
  const daysSinceReview = daysBetweenIso(record?.lastVerifiedAt, asOfDate);
  const validSourceUrl = safeHttpUrl(record?.sourceUrl || record?.url || '');
  const isFutureDate = daysSinceReview !== null && daysSinceReview < 0;
  const isDateStale = daysSinceReview !== null && daysSinceReview > staleAfterDays;

  let effectiveStatus = record?.verificationStatus || 'incomplete';
  if (!validSourceUrl && effectiveStatus === 'verified') {
    effectiveStatus = 'unavailable';
  } else if (effectiveStatus === 'verified' && isDateStale) {
    effectiveStatus = 'stale';
  }

  return {
    effectiveStatus,
    daysSinceReview,
    isDateStale,
    isFutureDate,
    hasValidUrl: Boolean(validSourceUrl),
    validSourceUrl,
    isFlagged: effectiveStatus !== 'verified',
  };
}

export function filterEprRecords(records, filters = {}, asOfDate = DEFAULT_AS_OF_DATE) {
  const query = redactEprText(filters.query || '', { max: 120, multiline: false }).text.toLowerCase();
  const state = filters.state || 'all';
  const role = filters.role || 'all';
  const recordType = filters.recordType || 'all';
  const status = filters.status || 'all';

  return (records || []).filter((record) => {
    const freshness = evaluateRecordFreshness(record, asOfDate);
    if (state !== 'all' && record.state !== state) return false;
    if (role !== 'all' && record.entityRole !== role) return false;
    if (recordType !== 'all' && record.recordType !== recordType) return false;
    if (status !== 'all' && freshness.effectiveStatus !== status) return false;
    if (query) {
      const haystack = [
        record.entityName,
        record.state,
        record.district,
        record.authority,
        record.ruleVersion,
        record.reportingPeriod,
        record.summary,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function summarizeDataHealth(records, asOfDate = DEFAULT_AS_OF_DATE) {
  const summary = {
    total: 0,
    verified: 0,
    stale: 0,
    unavailable: 0,
    conflicting: 0,
    incomplete: 0,
    superseded: 0,
  };
  for (const record of records || []) {
    summary.total += 1;
    const { effectiveStatus } = evaluateRecordFreshness(record, asOfDate);
    if (Object.hasOwn(summary, effectiveStatus)) {
      summary[effectiveStatus] += 1;
    }
  }
  return summary;
}

/**
 * Resolves the appropriate lead authority and official portal URLs based on
 * state, entity role, and operational footprint.
 */
export function resolveAuthorityPathway({
  state = '',
  role = 'citizen',
  footprint = 'unsure',
} = {}) {
  const stateMeta = STATE_OPTIONS.find((item) => item.name === state || item.code === state);
  const stateSource = stateMeta
    ? OFFICIAL_SOURCE_REFERENCES.find((src) => src.state === stateMeta.name)
    : null;
  const centralPortal = OFFICIAL_SOURCE_REFERENCES.find((src) => src.id === 'src-cpcb-common-epr');
  const pwmDashboard = OFFICIAL_SOURCE_REFERENCES.find((src) => src.id === 'src-cpcb-pwm-dashboard');
  const grievancePortal = OFFICIAL_SOURCE_REFERENCES.find((src) => src.id === 'src-cpgrams');

  let leadAuthority = 'CPCB & relevant SPCB / PCC';
  let routingReason =
    'Confirm whether the entity operates in 1–2 States/UTs (SPCB/PCC) or more than 2 States/UTs (CPCB).';

  if (role === 'pwp') {
    leadAuthority = stateMeta
      ? `${stateMeta.boardAcronym} (Host State Board) + CPCB Common EPR Portal`
      : 'Host State Pollution Control Board (SPCB / PCC) + CPCB';
    routingReason =
      'Plastic Waste Processors (PWPs) obtain Consent to Establish/Operate (CTE/CTO) and host-state registration from the SPCB/PCC, with compostable certification verified through CPCB.';
  } else if (role === 'ulb') {
    leadAuthority = stateMeta
      ? `District Admin / ULB + ${stateMeta.boardAcronym}`
      : 'District Admin / ULB + Host SPCB / PCC';
    routingReason =
      'Local bodies handle waste segregation, MRFs, and SUP enforcement, coordinating registration checks and processor consent queries with the SPCB/PCC.';
  } else if (footprint === 'multi_state') {
    leadAuthority = 'Central Pollution Control Board (CPCB)';
    routingReason =
      'PIBOs operating in more than two States/UTs register and report directly through CPCB on the unified Common EPR Portal.';
  } else if (footprint === 'single_state' || footprint === 'two_states') {
    leadAuthority = stateMeta
      ? `${stateMeta.boardAcronym} (via unified EPR workflow)`
      : 'Respective SPCB / PCC (via unified EPR workflow)';
    routingReason =
      'PIBOs operating in one or two States/UTs route registration and review through the concerned State Pollution Control Board or PCC.';
  }

  return {
    leadAuthority,
    routingReason,
    stateName: stateMeta ? stateMeta.name : state || 'Unspecified State / UT',
    primaryPortal: centralPortal,
    statePortal: stateSource || null,
    pwmDashboard,
    grievancePortal,
  };
}

export function groupRulesByJurisdiction(rules, stateFilter = 'all') {
  const groups = { national: [], state: [], district: [], department: [] };
  for (const rule of rules || []) {
    if (
      stateFilter !== 'all' &&
      rule.state !== 'National' &&
      rule.state !== 'All States / UTs' &&
      rule.state !== stateFilter
    ) {
      continue;
    }
    const bucket = groups[rule.jurisdictionTier] || groups.department;
    bucket.push(rule);
  }
  return groups;
}

/**
 * Generates a plain-text, privacy-redacted local verification note. Never claims
 * to certify compliance or submit anything to a government authority.
 */
export function buildRedactedVerificationNote(rawDraft, asOfDate = DEFAULT_AS_OF_DATE) {
  const { draft, redactedFields } = redactDraftObject(rawDraft);
  const routing = resolveAuthorityPathway({
    state: draft.state,
    role: draft.role,
    footprint: draft.footprint,
  });

  const checkedDate = isValidIsoDate(draft.checkedDate) ? draft.checkedDate : '';
  const daysOld = checkedDate ? daysBetweenIso(checkedDate, asOfDate) : null;
  const staleWarning =
    daysOld === null
      ? 'Date checked not provided — treat as unverified until confirmed.'
      : daysOld > STALE_AFTER_DAYS
        ? `Potentially stale (${daysOld} days old) — re-check the official portal.`
        : daysOld < 0
          ? 'Date checked is in the future — double-check the date.'
          : `Date entered (${checkedDate}) — not independently verified by this tool.`;

  const lines = [
    'PLASTIC WASTE EPR — PRIVATE VERIFICATION NOTE (LOCAL ONLY)',
    'Disclaimer: Not a compliance certificate, audit finding, or official submission.',
    `Role pathway: ${draft.role || 'Not selected'}`,
    `Record type: ${draft.recordType || 'Not selected'}`,
    `State / UT: ${routing.stateName}`,
    `District / city: ${draft.district || 'Not entered'}`,
    `Operational footprint: ${draft.footprint || 'unsure'}`,
    `Recommended lead authority: ${routing.leadAuthority}`,
    `Entity label: ${draft.entityName || 'Not entered'}`,
    `Reference (redacted if sensitive): ${draft.referenceCode || 'Not entered'}`,
    `Reporting period: ${draft.reportingPeriod || 'Not entered'}`,
    `Official source URL: ${draft.customSourceUrl || routing.primaryPortal?.url || 'Verify on epr.cpcb.gov.in'}`,
    `Source check status: ${staleWarning}`,
    `Factual observation: ${draft.observationNote || 'Not entered'}`,
    redactedFields.length > 0
      ? `Privacy note: Auto-redacted/sanitized fields: ${redactedFields.join(', ')}.`
      : 'Privacy note: No sensitive patterns detected; verify manually before sharing.',
  ];

  return {
    text: lines.join('\n'),
    redactedFields,
    routing,
  };
}

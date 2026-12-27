/**
 * @file engine.js
 * @description Pure logic for freshness/staleness evaluation, locality & department
 * filtering, authority routing, record health summaries, and printable redacted draft summaries.
 */

import { DEFAULT_AS_OF_DATE, STALE_AFTER_DAYS } from './catalog.js';
import { redactBiodiversityText, safeHttpUrl } from './privacy.js';
import { isValidIsoDate } from './schema.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function daysBetweenIsoDates(fromDate, toDate = DEFAULT_AS_OF_DATE) {
  if (!isValidIsoDate(fromDate) || !isValidIsoDate(toDate)) return null;
  const from = Date.parse(`${fromDate}T00:00:00Z`);
  const to = Date.parse(`${toDate}T00:00:00Z`);
  return Math.floor((to - from) / MS_PER_DAY);
}

/**
 * Evaluates source freshness and effective status without mutating the record.
 */
export function evaluateRecordFreshness(record, asOfDate = DEFAULT_AS_OF_DATE) {
  if (!record) {
    return {
      isStale: true,
      isUnavailable: true,
      isIncomplete: true,
      ageDays: null,
      effectiveStatus: 'unavailable',
      warnings: ['Record is missing.'],
    };
  }

  const warnings = [];
  const ageDays = daysBetweenIsoDates(record.lastVerifiedAt, asOfDate);
  const isStale =
    record.verificationStatus === 'stale' ||
    ageDays === null ||
    ageDays > STALE_AFTER_DAYS;
  const isUnavailable =
    record.verificationStatus === 'unavailable' ||
    (record.dataKind === 'official_reference' && !safeHttpUrl(record.url));
  const isIncomplete =
    record.verificationStatus === 'incomplete' ||
    !record.lastVerifiedAt ||
    (Object.prototype.hasOwnProperty.call(record, 'publishedAt') && !record.publishedAt);

  if (isUnavailable) {
    warnings.push('Upstream source link is unavailable. Use the parent SBB or NBA portal.');
  }
  if (isStale) {
    warnings.push(
      ageDays === null
        ? 'Verification date is missing or invalid; re-verify with the official source.'
        : `Last verified ${ageDays} days ago (exceeds ${STALE_AFTER_DAYS}-day freshness window).`,
    );
  }
  if (isIncomplete) {
    warnings.push('Record metadata is incomplete (e.g. missing publication date or version).');
  }
  if (record.verificationStatus === 'conflicting') {
    warnings.push('Conflicting notices detected; confirm in writing with the BMC or SBB.');
  }
  if (record.verificationStatus === 'superseded') {
    warnings.push('Superseded historical record; refer to the linked newer edition.');
  }

  let effectiveStatus = record.verificationStatus || 'incomplete';
  if (isUnavailable) effectiveStatus = 'unavailable';
  else if (record.verificationStatus === 'superseded') effectiveStatus = 'superseded';
  else if (record.verificationStatus === 'conflicting') effectiveStatus = 'conflicting';
  else if (isIncomplete) effectiveStatus = 'incomplete';
  else if (isStale) effectiveStatus = 'stale';

  return {
    isStale,
    isUnavailable,
    isIncomplete,
    ageDays,
    effectiveStatus,
    warnings,
  };
}

/**
 * Filters BMC/PBR directory entries across locality, body type, status, and free text.
 */
export function filterDirectoryRecords(records = [], filters = {}, asOfDate = DEFAULT_AS_OF_DATE) {
  const query = String(filters.query || '').trim().toLowerCase();
  const state = filters.state || 'all';
  const district = filters.district || 'all';
  const localBodyType = filters.localBodyType || 'all';
  const pbrStatus = filters.pbrStatus || 'all';
  const verificationStatus = filters.verificationStatus || 'all';

  return records.filter((record) => {
    if (state !== 'all' && record.state !== state) return false;
    if (district !== 'all' && record.district !== district) return false;
    if (localBodyType !== 'all' && record.localBodyType !== localBodyType) return false;
    if (pbrStatus !== 'all' && record.pbrStatus !== pbrStatus) return false;

    const freshness = evaluateRecordFreshness(record, asOfDate);
    if (verificationStatus !== 'all' && freshness.effectiveStatus !== verificationStatus) {
      return false;
    }

    if (query) {
      const haystack = [
        record.committeeName,
        record.state,
        record.district,
        record.localBodyType,
        record.department,
        record.bmcCode,
        record.pbrTitle,
        record.accessMode,
        record.correctionAuthority,
        ...(record.highlights || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Computes data-health counts for transparent status banners.
 */
export function summarizeDirectoryHealth(records = [], asOfDate = DEFAULT_AS_OF_DATE) {
  const summary = {
    total: records.length,
    verified: 0,
    stale: 0,
    unavailable: 0,
    incomplete: 0,
    conflicting: 0,
    superseded: 0,
  };

  for (const record of records) {
    const { effectiveStatus } = evaluateRecordFreshness(record, asOfDate);
    if (Object.prototype.hasOwnProperty.call(summary, effectiveStatus)) {
      summary[effectiveStatus] += 1;
    }
  }
  return summary;
}

/**
 * Groups rules by jurisdiction tier preserving order.
 */
export function groupRulesByJurisdiction(rules = [], stateFilter = 'all') {
  const filtered =
    stateFilter === 'all'
      ? rules
      : rules.filter((r) => r.state === 'All India' || r.state === stateFilter);

  return filtered.reduce((acc, rule) => {
    const key = rule.jurisdictionTier || 'national';
    if (!acc[key]) acc[key] = [];
    acc[key].push(rule);
    return acc;
  }, {});
}

/**
 * Identifies the primary official authority pathway based on selected state & need.
 */
export function recommendAuthorityPath({
  state = 'All India',
  requestType = 'inspect_pbr',
  sources = [],
} = {}) {
  const stateSource = sources.find(
    (s) =>
      s.dataKind === 'official_reference' &&
      s.jurisdictionTier === 'state' &&
      s.state === state,
  );
  const nbaSource = sources.find((s) => s.id === 'src-nba');
  const cpgramsSource = sources.find((s) => s.id === 'src-cpgrams');

  if (requestType === 'missing_bmc') {
    return {
      primaryAuthority: stateSource ? stateSource.authority : 'Concerned State Biodiversity Board (SBB)',
      escalationPath: 'State Biodiversity Board -> National Biodiversity Authority -> CPGRAMS (central matters)',
      portalUrl: safeHttpUrl(stateSource?.url || nbaSource?.url || cpgramsSource?.url || ''),
      portalLabel: stateSource ? stateSource.title : 'NBA Official Portal',
      note: 'Because BMC constitution is a state-guided local-body duty under Section 41, start with your State Biodiversity Board.',
    };
  }

  if (requestType === 'correct_pbr') {
    return {
      primaryAuthority: 'Local BMC Chairperson / Member-Secretary',
      escalationPath: `Local BMC -> District Technical Support Group (TSG) -> ${stateSource ? stateSource.authority : 'State Biodiversity Board'}`,
      portalUrl: safeHttpUrl(stateSource?.url || nbaSource?.url || ''),
      portalLabel: stateSource ? stateSource.title : 'NBA Official Portal',
      note: 'Submit factual corrections with non-sensitive evidence. Community knowledge additions require Prior Informed Consent (PIC).',
    };
  }

  return {
    primaryAuthority: 'Local BMC / Local Body Office (or SBB e-PBR portal)',
    escalationPath: `Local BMC -> ${stateSource ? stateSource.authority : 'State Biodiversity Board'} -> NBA`,
    portalUrl: safeHttpUrl(stateSource?.url || nbaSource?.url || ''),
    portalLabel: stateSource ? stateSource.title : 'NBA Official Portal',
    note: 'Check if an online summary is published first. Sensitive traditional knowledge and exact endangered-species locations are redacted from public copies.',
  };
}

/**
 * Generates a plain-text redacted summary of a user's local draft for printing or manual copy.
 */
export function buildPrintableDraftSummary(draft = {}, asOfDate = DEFAULT_AS_OF_DATE) {
  const safeCommittee = redactBiodiversityText(draft.committeeRef || '').text || 'Not specified';
  const safeSummary = redactBiodiversityText(draft.requestSummary || '').text || 'Not specified';
  const safeSpecies = redactBiodiversityText(draft.speciesOrHabitatNote || '').text || 'None noted';
  const safeEvidence = redactBiodiversityText(draft.evidenceNote || '').text || 'None listed';
  const safeRef = redactBiodiversityText(draft.userRefNote || '').text || 'None';

  const typeLabels = {
    inspect_pbr: 'Inspect / request copy of published PBR',
    correct_pbr: 'Request factual correction or update in PBR',
    missing_bmc: 'Enquire about BMC status / missing register',
  };

  return [
    'LOCAL CIVIC PREPARATION DRAFT — NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY',
    `Prepared on (reference date): ${asOfDate}`,
    'Official Status: Unverified local draft (Civic Help Setu has no live filing integration)',
    '----------------------------------------------------------------------',
    `Request Type: ${typeLabels[draft.requestType] || 'Unspecified'}`,
    `State / UT: ${draft.state || 'Not specified'}`,
    `District: ${draft.district || 'Not specified'}`,
    `Local Body / BMC: ${safeCommittee}`,
    `Observation / Reference Date: ${draft.observedDate || 'Not specified'}`,
    `User Reference (redacted): ${safeRef}`,
    `Community Knowledge Involved: ${draft.involvesCommunityKnowledge ? (draft.communityConsentConfirmed ? 'Yes — user marked PIC confirmed' : 'Yes — PIC NOT confirmed (do not share publicly)') : 'No'}`,
    '',
    'Request Summary (redacted):',
    safeSummary,
    '',
    'Generalized Species / Habitat Note (redacted):',
    safeSpecies,
    '',
    'Supporting Documents / Evidence Note (redacted):',
    safeEvidence,
    '----------------------------------------------------------------------',
    'Privacy Reminder: Remove personal ID scans, phone numbers, exact GPS of rare species, and unconsented oral remedies before submitting directly to the official BMC/SBB office.',
  ].join('\n');
}

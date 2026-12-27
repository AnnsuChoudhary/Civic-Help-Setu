/**
 * @file engine.js
 * @description Pure domain logic for Issue #6482:
 * - Official source freshness / staleness / availability evaluation
 * - Jurisdiction-aware statutory authority routing recommendation
 * - Official source filtering & integrity verification
 * - Case-stage validation, duplicate detection, chronology checks
 * - Privacy-safe JSON, CSV (CWE-1236 safe), and TXT summary exports
 */

import {
  AGING_AFTER_DAYS,
  ALLOWED_OFFICIAL_HOSTS,
  AUTHORITIES_DIRECTORY,
  CASE_STAGES,
  DEFAULT_REFERENCE_DATE,
  ISSUE_TYPES,
  OFFICIAL_SOURCES,
  STALE_AFTER_DAYS,
  STATE_PROFILES,
  WETLAND_CATEGORIES,
} from './catalog.js';
import {
  neutralizeCsvCell,
  redactSensitiveText,
  safeHttpsUrl,
  sanitizePlainLine,
  validateMaskedReference,
} from './privacy.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoUtc(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) return null;
  const parsed = Date.parse(`${dateStr}T00:00:00Z`);
  return Number.isNaN(parsed) ? null : parsed;
}

export function daysBetweenIso(earlierIso, laterIso) {
  const start = parseIsoUtc(earlierIso);
  const end = parseIsoUtc(laterIso);
  if (start === null || end === null) return null;
  return Math.floor((end - start) / 86_400_000);
}

export function evaluateSourceStatus(source, asOfDate = DEFAULT_REFERENCE_DATE) {
  const safeUrl = safeHttpsUrl(source?.url, ALLOWED_OFFICIAL_HOSTS);
  const explicitState = source?.availability || 'verified';
  const ageDays = source?.lastVerifiedDate ? daysBetweenIso(source.lastVerifiedDate, asOfDate) : null;

  if (!safeUrl) {
    return {
      status: 'unavailable',
      label: 'Unsafe or invalid URL',
      ageDays,
      isAlert: true,
      safeUrl: null,
    };
  }

  if (explicitState === 'unavailable') {
    return { status: 'unavailable', label: 'Unavailable', ageDays, isAlert: true, safeUrl };
  }
  if (explicitState === 'conflicting') {
    return { status: 'conflicting', label: 'Conflicting', ageDays, isAlert: true, safeUrl };
  }
  if (explicitState === 'incomplete' || !source?.lastVerifiedDate) {
    return { status: 'incomplete', label: 'Incomplete', ageDays, isAlert: true, safeUrl };
  }
  if (explicitState === 'stale' || (ageDays !== null && ageDays > STALE_AFTER_DAYS)) {
    return {
      status: 'stale',
      label: `Stale (>${STALE_AFTER_DAYS} days)`,
      ageDays,
      isAlert: true,
      safeUrl,
    };
  }
  if (ageDays !== null && ageDays > AGING_AFTER_DAYS) {
    return {
      status: 'aging',
      label: 'Aging (re-verify soon)',
      ageDays,
      isAlert: false,
      safeUrl,
    };
  }
  return { status: 'verified', label: 'Verified', ageDays, isAlert: false, safeUrl };
}

export function summarizeSourceHealth(sources = OFFICIAL_SOURCES, asOfDate = DEFAULT_REFERENCE_DATE) {
  const counts = {
    total: sources.length,
    verified: 0,
    aging: 0,
    stale: 0,
    unavailable: 0,
    conflicting: 0,
    incomplete: 0,
  };

  for (const src of sources) {
    const evalRes = evaluateSourceStatus(src, asOfDate);
    if (counts[evalRes.status] !== undefined) {
      counts[evalRes.status] += 1;
    }
  }

  return counts;
}

export function buildRoutingPlan({
  stateCode = 'KL',
  districtId = '',
  wetlandCategoryId = 'rule7_notified',
  issueTypeId = 'filling_construction',
  asOfDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const state = STATE_PROFILES.find((s) => s.code === stateCode) || STATE_PROFILES[STATE_PROFILES.length - 1];
  const district =
    state.districts.find((d) => d.id === districtId) || state.districts[0];
  const category =
    WETLAND_CATEGORIES.find((c) => c.id === wetlandCategoryId) || WETLAND_CATEGORIES[0];
  const issue =
    ISSUE_TYPES.find((i) => i.id === issueTypeId) || ISSUE_TYPES[0];

  const primaryAuthorityIds = new Set(['auth-swa', 'auth-dwc']);
  if (issue.id === 'solid_waste_sewage') primaryAuthorityIds.add('auth-spcb');
  if (issue.id === 'tree_or_habitat_damage' || category.id === 'forest_or_protected') {
    primaryAuthorityIds.add('auth-forest');
  }
  if (category.id === 'local_pond_revenue' || issue.id === 'illegal_abstraction_drain') {
    primaryAuthorityIds.add('auth-local');
  }
  if (issue.id === 'boundary_dispute_record') {
    primaryAuthorityIds.add('auth-local');
    primaryAuthorityIds.add('auth-rti');
  }
  if (issue.id === 'unanswered_complaint') {
    primaryAuthorityIds.add('auth-cpgrams');
    primaryAuthorityIds.add('auth-rti');
    primaryAuthorityIds.add('auth-ngt');
  }
  if (issue.id === 'filling_construction') {
    primaryAuthorityIds.add('auth-moef-parivesh');
  }

  const orderedAuthorities = AUTHORITIES_DIRECTORY.filter((a) =>
    primaryAuthorityIds.has(a.id),
  );

  const stateSources = OFFICIAL_SOURCES.filter(
    (s) => s.stateCode === state.code || s.stateCode === 'ALL',
  ).map((s) => ({
    ...s,
    evaluation: evaluateSourceStatus(s, asOfDate),
  }));

  const stateSpecificAlerts = stateSources.filter(
    (s) => s.stateCode === state.code && s.evaluation.isAlert,
  );

  const overlapNotes = [category.overlapWarning];
  if (category.id === 'coastal_crz') {
    overlapNotes.push('Coastal/estuarine wetlands may require parallel verification with the State Coastal Zone Management Authority (SCZMA).');
  }
  if (category.id === 'inventory_only') {
    overlapNotes.push('Never assert statutory encroachment solely from a 1:50,000 NWIA/VEDAS map polygon. Request ground-truthing status first.');
  }

  return {
    state,
    district,
    category,
    issue,
    primaryDepartment:
      category.id === 'forest_or_protected'
        ? 'State Forest & Wildlife Department (Rule 3 Overlap)'
        : category.id === 'coastal_crz'
          ? 'State Coastal Zone Management Authority (SCZMA) & State Wetland Authority'
          : issue.primaryDepartment,
    urgentEscalationRecommended: issue.needsUrgentFlag,
    recommendedAuthorities: orderedAuthorities,
    relevantSources: stateSources,
    stateSpecificAlerts,
    overlapNotes,
    submitsOfficially: false,
    verifiesEligibilityOrLegality: false,
  };
}

export function filterOfficialSources(
  sources = OFFICIAL_SOURCES,
  { query = '', stateCode = 'ALL', statusFilter = 'all', asOfDate = DEFAULT_REFERENCE_DATE } = {},
) {
  const normalizedQuery = query.trim().toLowerCase();

  return sources
    .map((source) => ({
      ...source,
      evaluation: evaluateSourceStatus(source, asOfDate),
    }))
    .filter((item) => {
      if (stateCode !== 'ALL' && item.stateCode !== stateCode && item.stateCode !== 'ALL') {
        return false;
      }
      if (statusFilter !== 'all' && item.evaluation.status !== statusFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = [
        item.title,
        item.department,
        item.recordType,
        item.stateCode,
        item.statusNote,
        item.url,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
}

export function validateCaseEntry(input, existingEntries = [], asOfDate = DEFAULT_REFERENCE_DATE) {
  const errors = {};
  const refCheck = validateMaskedReference(input?.maskedReference);
  if (!refCheck.valid) {
    errors.maskedReference = refCheck.error;
  } else {
    const duplicate = existingEntries.some(
      (entry) =>
        entry.id !== input?.id &&
        entry.maskedReference.toLowerCase() === refCheck.value.toLowerCase(),
    );
    if (duplicate) {
      errors.maskedReference = 'A local entry with this masked reference already exists.';
    }
  }

  const rawTitle = typeof input?.title === 'string' ? input.title.trim() : '';
  if (!rawTitle || rawTitle.length < 4) {
    errors.title = 'Provide a short factual title (at least 4 characters).';
  }

  const stageIds = new Set(CASE_STAGES.map((s) => s.id));
  if (!stageIds.has(input?.stageId)) {
    errors.stageId = 'Select a valid case stage.';
  }

  const subDate = input?.submittedDate || '';
  const updDate = input?.lastUpdatedDate || '';
  if (subDate && !parseIsoUtc(subDate)) {
    errors.submittedDate = 'Use YYYY-MM-DD format for submission date.';
  }
  if (updDate && !parseIsoUtc(updDate)) {
    errors.lastUpdatedDate = 'Use YYYY-MM-DD format for last updated date.';
  }
  if (subDate && updDate && parseIsoUtc(subDate) !== null && parseIsoUtc(updDate) !== null) {
    if (daysBetweenIso(subDate, updDate) < 0) {
      errors.lastUpdatedDate = 'Last updated date cannot be earlier than submission date.';
    }
  }
  if (subDate && parseIsoUtc(subDate) !== null && daysBetweenIso(subDate, asOfDate) < -365) {
    errors.submittedDate = 'Submission date appears too far in the future.';
  }

  const redactedTitle = redactSensitiveText(rawTitle);
  const redactedNotes = redactSensitiveText(input?.sanitizedNotes || '');

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    redactedWarnings: Array.from(new Set([...redactedTitle.redactedKeys, ...redactedNotes.redactedKeys])),
    sanitizedEntry: {
      id: input?.id || `local-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      maskedReference: refCheck.valid ? refCheck.value : '',
      title: redactedTitle.sanitized.slice(0, 120),
      stateCode: input?.stateCode || 'OTHER',
      districtName: sanitizePlainLine(input?.districtName || 'Verify locally', 80),
      wetlandCategoryId: input?.wetlandCategoryId || 'inventory_only',
      issueTypeId: input?.issueTypeId || 'boundary_dispute_record',
      authorityName: redactSensitiveText(input?.authorityName || 'State / UT Wetland Authority').sanitized.slice(0, 120),
      stageId: stageIds.has(input?.stageId) ? input.stageId : 'observation_logged',
      submittedDate: subDate,
      lastUpdatedDate: updDate || subDate,
      sanitizedNotes: redactedNotes.sanitized.slice(0, 600),
      origin: 'user_entered',
      officiallyConfirmed: false,
      isIllustrativeSample: false,
    },
  };
}

export function buildPrivacySafeExport(entries = [], format = 'json') {
  const safeEntries = entries.map((entry) => ({
    maskedReference: sanitizePlainLine(entry.maskedReference, 40),
    title: redactSensitiveText(entry.title).sanitized,
    stateCode: sanitizePlainLine(entry.stateCode, 10),
    districtName: sanitizePlainLine(entry.districtName, 80),
    authorityName: redactSensitiveText(entry.authorityName).sanitized,
    stageId: sanitizePlainLine(entry.stageId, 40),
    submittedDate: sanitizePlainLine(entry.submittedDate, 10),
    lastUpdatedDate: sanitizePlainLine(entry.lastUpdatedDate, 10),
    origin: entry.isIllustrativeSample ? 'illustrative_sample' : 'user_entered',
    officiallyConfirmed: false,
    sanitizedNotes: redactSensitiveText(entry.sanitizedNotes).sanitized,
  }));

  if (format === 'csv') {
    const headers = [
      'maskedReference',
      'title',
      'stateCode',
      'districtName',
      'authorityName',
      'stageId',
      'submittedDate',
      'lastUpdatedDate',
      'origin',
      'officiallyConfirmed',
      'sanitizedNotes',
    ];
    const rows = safeEntries.map((row) =>
      headers.map((key) => neutralizeCsvCell(row[key])).join(','),
    );
    return [headers.map(neutralizeCsvCell).join(','), ...rows].join('\n');
  }

  if (format === 'txt') {
    const header = [
      'CIVIC HELP SETU — PRIVACY-SAFE WETLAND CASE SUMMARY',
      'Notice: User-entered local tracking notes only. NOT an official government filing or confirmed case status.',
      'Do NOT include Aadhaar, PAN, phone numbers, emails, bank details, or private landholder/complainant names.',
      '--------------------------------------------------------------------',
    ];
    if (safeEntries.length === 0) {
      return [...header, 'No local case entries saved.'].join('\n');
    }
    const body = safeEntries.map((e, i) => [
      `${i + 1}. Ref: ${e.maskedReference} | Stage: ${e.stageId} | State/District: ${e.stateCode} / ${e.districtName}`,
      `   Title: ${e.title}`,
      `   Authority: ${e.authorityName}`,
      `   Dates: Submitted ${e.submittedDate || 'n/a'} | Updated ${e.lastUpdatedDate || 'n/a'}`,
      `   Provenance: ${e.origin} (officiallyConfirmed: false)`,
      e.sanitizedNotes ? `   Notes: ${e.sanitizedNotes}` : '',
    ].filter(Boolean).join('\n'));
    return [...header, ...body].join('\n\n');
  }

  return JSON.stringify(
    {
      disclaimer:
        'Independent civic tracking export. All user-entered entries are unverified locally stored notes, NOT official government records.',
      schemaVersion: 1,
      entries: safeEntries,
    },
    null,
    2,
  );
}

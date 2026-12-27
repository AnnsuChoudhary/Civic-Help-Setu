/**
 * @file engine.js
 * @description Pure domain logic for source freshness/staleness evaluation, schema validation,
 * jurisdiction-aware triage & authority routing, privacy-safe grievance tracking,
 * chronology validation, and JSON/CSV/plain-text export generation (#6485).
 */

import {
  DEFAULT_REFERENCE_DATE,
  DEPARTMENTS,
  FAILURE_REASONS,
  OFFICIAL_SOURCES,
  SCHEMES,
  STALE_AFTER_DAYS,
  STATE_VARIATIONS,
} from './catalog.js';
import {
  csvEscape,
  getSafeOfficialUrl,
  scanAndRedactSensitiveText,
  validateMaskedReference,
} from './privacy.js';

function parseIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return null;
  }
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function daysBetweenIso(fromIso, toIso = DEFAULT_REFERENCE_DATE) {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  if (!from || !to) return null;
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Evaluates a single official source record for health, freshness, and safe URL.
 */
export function evaluateSourceHealth(
  source,
  referenceDate = DEFAULT_REFERENCE_DATE,
  staleAfterDays = STALE_AFTER_DAYS
) {
  if (!source || typeof source !== 'object') {
    return {
      effectiveStatus: 'incomplete',
      isFresh: false,
      isAttentionRequired: true,
      daysSinceVerified: null,
      safeUrl: '',
      warning: 'Missing source record metadata.',
    };
  }

  const safeUrl = getSafeOfficialUrl(source.url);
  const daysSinceVerified = daysBetweenIso(source.lastVerifiedAt, referenceDate);

  let effectiveStatus;
  let warning = '';

  if (!safeUrl) {
    effectiveStatus = 'unavailable';
    warning = 'Link blocked because it is missing or not a valid HTTPS official URL.';
  } else if (source.status === 'unavailable') {
    effectiveStatus = 'unavailable';
    warning =
      'Portal flagged temporarily unavailable. Keep baseline guidance visible and confirm directly with the local office.';
  } else if (source.status === 'conflicting') {
    effectiveStatus = 'conflicting';
    warning =
      'Conflicting or differing local circulars reported. Confirm the operative order with the District/Tehsil office.';
  } else if (source.status === 'incomplete' || daysSinceVerified === null) {
    effectiveStatus = 'incomplete';
    warning =
      'Missing or unparsed verification date / circular mapping. Verify directly on the official portal.';
  } else if (daysSinceVerified < 0) {
    effectiveStatus = 'unverified';
    warning =
      'Verification date is in the future relative to the reference date — treat as unverified.';
  } else if (daysSinceVerified > staleAfterDays || source.status === 'stale') {
    effectiveStatus = 'stale';
    warning = `Last verified ${daysSinceVerified} days ago (exceeds ${staleAfterDays}-day review cycle). Re-check latest circulars.`;
  } else if (source.status === 'verified') {
    effectiveStatus = 'verified';
  } else {
    effectiveStatus = 'unverified';
    warning = 'Source has not completed verification.';
  }

  const isAttentionRequired = effectiveStatus !== 'verified';

  return {
    effectiveStatus,
    isFresh: effectiveStatus === 'verified',
    isAttentionRequired,
    daysSinceVerified,
    safeUrl,
    warning,
  };
}

/**
 * Validates the integrity of the catalog sources and reports any issues.
 */
export function validateCatalogSources(sources = OFFICIAL_SOURCES, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!Array.isArray(sources)) {
    return { valid: false, errors: ['Sources list must be an array.'], evaluated: [] };
  }
  const seen = new Set();
  const errors = [];
  const evaluated = [];

  for (const src of sources) {
    if (!src || !src.id) {
      errors.push('Source entry missing id.');
      continue;
    }
    if (seen.has(src.id)) {
      errors.push(`Duplicate source id: ${src.id}`);
    }
    seen.add(src.id);

    if (!src.title || !src.authority) {
      errors.push(`Source ${src.id} missing title or authority.`);
    }
    if (!getSafeOfficialUrl(src.url)) {
      errors.push(`Source ${src.id} has invalid or non-HTTPS URL.`);
    }

    evaluated.push({
      ...src,
      health: evaluateSourceHealth(src, referenceDate),
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    evaluated,
  };
}

/**
 * Filters official sources by scheme, state, status, and search query.
 */
export function filterSources(
  sources = OFFICIAL_SOURCES,
  { schemeId = 'all', stateId = 'all', status = 'all', query = '' } = {},
  referenceDate = DEFAULT_REFERENCE_DATE
) {
  const q = String(query ?? '').trim().toLowerCase();

  return sources
    .map((src) => ({
      ...src,
      health: evaluateSourceHealth(src, referenceDate),
    }))
    .filter((src) => {
      if (schemeId !== 'all' && Array.isArray(src.schemes) && !src.schemes.includes(schemeId)) {
        return false;
      }
      if (stateId !== 'all') {
        const matchesState =
          stateId === 'national_default'
            ? src.stateCode === 'IN'
            : src.stateCode === stateId || src.stateCode === 'IN';
        if (!matchesState) return false;
      }
      if (status !== 'all' && src.health.effectiveStatus !== status) {
        return false;
      }
      if (q) {
        const haystack = [
          src.title,
          src.authority,
          src.summary,
          src.note,
          src.stateCode,
          src.jurisdictionLevel,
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
 * Builds the complete step-by-step correction plan for a user's selection.
 */
export function buildCorrectionPlan(config = {}, options = {}) {
  const referenceDate = options.referenceDate || DEFAULT_REFERENCE_DATE;
  const scheme = SCHEMES.find((s) => s.id === config.schemeId) || SCHEMES[0];
  const state = STATE_VARIATIONS.find((s) => s.id === config.stateId) || STATE_VARIATIONS[0];
  const district =
    state.districts.find((d) => d.id === config.districtId) || state.districts[0];
  const department =
    DEPARTMENTS.find((d) => d.id === config.departmentId) || DEPARTMENTS[0];
  const reason =
    FAILURE_REASONS.find((r) => r.id === config.reasonId) || FAILURE_REASONS[0];

  const relevantSources = filterSources(
    options.sources || OFFICIAL_SOURCES,
    {
      schemeId: scheme.id,
      stateId: state.id,
      status: 'all',
      query: '',
    },
    referenceDate
  );

  const attentionSources = relevantSources.filter((s) => s.health.isAttentionRequired);

  const refValidation = validateMaskedReference(config.referenceAlias || '');
  const failureDateObj = parseIsoDate(config.failureDate || '');
  const refDateObj = parseIsoDate(referenceDate);
  let failureDateError = '';
  if (config.failureDate && !failureDateObj) {
    failureDateError = 'Enter a valid date in YYYY-MM-DD format.';
  } else if (failureDateObj && refDateObj && failureDateObj > refDateObj) {
    failureDateError = 'Failure date cannot be in the future.';
  }

  let primaryContact = reason.primaryAuthority;
  if (reason.id === 'pfms_treasury_error' && department.id === 'agriculture_insurance') {
    primaryContact =
      'District Agriculture Officer / PMFBY Insurer Nodal Officer (confirm whether error originated in PFMS/state subsidy file or insurer NEFT batch).';
  } else if (
    reason.id === 'aadhaar_not_seeded_npci' &&
    department.id === 'bank_branch'
  ) {
    primaryContact =
      'Your Home Bank Branch Manager / DBT Nodal Officer — request active NPCI mapper seeding confirmation slip.';
  }

  return {
    scheme,
    state,
    district,
    department,
    reason,
    primaryContact,
    relevantSources,
    attentionSources,
    hasAttentionSources: attentionSources.length > 0,
    validation: {
      referenceValid: refValidation.valid,
      referenceReason: refValidation.reason,
      failureDateValid: !failureDateError,
      failureDateError,
    },
    daysSinceFailure:
      failureDateObj && !failureDateError
        ? daysBetweenIso(config.failureDate, referenceDate)
        : null,
    nonImpersonationNote:
      'Independent civic guide only. A bank rejection does not verify or revoke eligibility, and this tool cannot submit forms or query live government servers.',
  };
}

export const ACTION_TYPES = [
  { id: 'rejection_received', label: 'Rejection SMS / notice received' },
  { id: 'seeding_requested', label: 'Aadhaar-DBT / NPCI seeding requested' },
  { id: 'kyc_updated', label: 'Bank re-KYC / IFSC / reactivation completed' },
  { id: 'correction_submitted', label: 'Correction request submitted to office' },
  { id: 'repush_requested', label: 'Payment re-initiation requested' },
  { id: 'grievance_filed', label: 'Grievance / escalation reference logged' },
];

export const TRACKER_STATUSES = [
  { id: 'open', label: 'Open' },
  { id: 'pending', label: 'Pending office/bank action' },
  { id: 'resolved', label: 'Resolved (user-noted)' },
];

/**
 * Validates and sanitizes a user-entered tracker entry.
 * Always marks entries as `origin: 'user_entered'` and `officiallyConfirmed: false`.
 */
export function validateAndSanitizeEntry(raw, existingEntries = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const errors = [];
  const eventDate = String(raw?.eventDate ?? '').trim();
  const authorityRaw = String(raw?.authority ?? '').trim();
  const referenceRaw = String(raw?.referenceAlias ?? '').trim();
  const notesRaw = String(raw?.notes ?? '').trim();
  const actionType = ACTION_TYPES.some((t) => t.id === raw?.actionType)
    ? raw.actionType
    : ACTION_TYPES[0].id;
  const status = TRACKER_STATUSES.some((s) => s.id === raw?.status)
    ? raw.status
    : 'open';

  const parsedDate = parseIsoDate(eventDate);
  const parsedRef = parseIsoDate(referenceDate);
  if (!parsedDate) {
    errors.push('Event date is required (YYYY-MM-DD).');
  } else if (parsedRef && parsedDate > parsedRef) {
    errors.push('Event date cannot be in the future.');
  }

  if (!authorityRaw) {
    errors.push('Office / bank name is required (keep it generic, no personal contacts).');
  }

  const refCheck = validateMaskedReference(referenceRaw);
  if (!refCheck.valid) {
    errors.push(refCheck.reason);
  }

  const authScan = scanAndRedactSensitiveText(authorityRaw);
  const noteScan = scanAndRedactSensitiveText(notesRaw);
  const totalRedactions = authScan.redactedCount + noteScan.redactedCount;

  // Duplicate check (same date + actionType + masked reference)
  const isDuplicate = existingEntries.some(
    (e) =>
      e.eventDate === eventDate &&
      e.actionType === actionType &&
      (e.referenceAlias || '').toLowerCase() === (refCheck.sanitized || '').toLowerCase() &&
      refCheck.sanitized !== ''
  );
  if (isDuplicate) {
    errors.push('An entry with the same date, action type, and masked reference already exists.');
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      redactedCount: totalRedactions,
      entry: null,
    };
  }

  const safeId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    ok: true,
    errors: [],
    redactedCount: totalRedactions,
    entry: {
      id: safeId,
      eventDate,
      authority: authScan.redactedText.slice(0, 120),
      actionType,
      referenceAlias: refCheck.sanitized,
      status,
      notes: noteScan.redactedText.slice(0, 600),
      origin: 'user_entered',
      officiallyConfirmed: false,
    },
  };
}

/**
 * Checks tracker timeline ordering and flags any chronology warnings
 * (e.g., re-push requested before a rejection notice or seeding request).
 */
export function analyzeTimelineChronology(entries = []) {
  const sorted = [...entries].sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const warnings = [];

  const firstRejection = sorted.find((e) => e.actionType === 'rejection_received');
  const firstRepush = sorted.find((e) => e.actionType === 'repush_requested');
  if (firstRejection && firstRepush && firstRepush.eventDate < firstRejection.eventDate) {
    warnings.push(
      'A payment re-initiation entry is dated earlier than the recorded rejection notice — double-check dates.'
    );
  }

  const seenRefs = new Set();
  for (const e of sorted) {
    if (e.referenceAlias && e.actionType === 'grievance_filed') {
      const key = `${e.eventDate}:${e.referenceAlias.toLowerCase()}`;
      if (seenRefs.has(key)) {
        warnings.push(`Duplicate grievance alias ${e.referenceAlias} on ${e.eventDate}.`);
      }
      seenRefs.add(key);
    }
  }

  return { sorted, warnings };
}

/**
 * Builds a privacy-safe JSON export separating official plan metadata from user-entered notes.
 */
export function buildJsonExport(plan, entries = [], checkedDocIds = []) {
  const { sorted, warnings } = analyzeTimelineChronology(entries);
  return JSON.stringify(
    {
      schema: 'civic-help-setu.disaster-bank-rejection.export.v1',
      disclaimer:
        'Independent civic-information summary. Does NOT verify eligibility, submit forms, or confirm live bank/DBT status.',
      exportedAt: new Date().toISOString(),
      officialContext: {
        scheme: plan.scheme.name,
        state: plan.state.name,
        district: plan.district.name,
        department: plan.department.label,
        reason: plan.reason.label,
        primaryAuthority: plan.primaryContact,
        sources: plan.relevantSources.map((s) => ({
          id: s.id,
          title: s.title,
          url: s.health.safeUrl,
          jurisdictionLevel: s.jurisdictionLevel,
          lastVerifiedAt: s.lastVerifiedAt || null,
          status: s.health.effectiveStatus,
        })),
      },
      userEntered: {
        origin: 'user_entered',
        officiallyConfirmed: false,
        checkedDocumentIds: checkedDocIds,
        chronologyWarnings: warnings,
        entries: sorted.map((e) => ({
          eventDate: e.eventDate,
          actionType: e.actionType,
          authority: scanAndRedactSensitiveText(e.authority).redactedText,
          referenceAlias: validateMaskedReference(e.referenceAlias).sanitized,
          status: e.status,
          notes: scanAndRedactSensitiveText(e.notes).redactedText,
          origin: 'user_entered',
          officiallyConfirmed: false,
        })),
      },
    },
    null,
    2
  );
}

/**
 * Builds a CSV export with spreadsheet formula injection neutralization.
 */
export function buildCsvExport(entries = []) {
  const { sorted } = analyzeTimelineChronology(entries);
  const header = [
    'eventDate',
    'actionType',
    'authority',
    'maskedReference',
    'status',
    'notes',
    'origin',
    'officiallyConfirmed',
  ]
    .map(csvEscape)
    .join(',');

  const rows = sorted.map((e) =>
    [
      e.eventDate,
      e.actionType,
      scanAndRedactSensitiveText(e.authority).redactedText,
      validateMaskedReference(e.referenceAlias).sanitized,
      e.status,
      scanAndRedactSensitiveText(e.notes).redactedText,
      'user_entered',
      'false',
    ]
      .map(csvEscape)
      .join(',')
  );

  return [header, ...rows].join('\n');
}

/**
 * Builds a plain-text printable summary suitable for carrying to a bank branch or Tehsil office.
 */
export function buildPrintableSummaryText(plan, entries = [], checkedDocIds = []) {
  const { sorted } = analyzeTimelineChronology(entries);
  const lines = [
    'CIVIC HELP SETU — DISASTER COMPENSATION BANK CORRECTION SUMMARY',
    'Issue #6485 | Independent civic guide (NOT a government order or portal)',
    '',
    `Scheme: ${plan.scheme.name}`,
    `State / District: ${plan.state.name} / ${plan.district.name}`,
    `Department: ${plan.department.label}`,
    `Failure Reason: ${plan.reason.label}`,
    `Primary Authority: ${plan.primaryContact}`,
    '',
    'STEP-BY-STEP CORRECTION SEQUENCE:',
    ...plan.reason.steps.map((s, idx) => `  ${idx + 1}. ${s.title} — ${s.detail}`),
    '',
    'DOCUMENT CHECKLIST:',
    ...plan.reason.documents.map(
      (d) => `  [${checkedDocIds.includes(d.id) ? 'x' : ' '}] ${d.label}${d.required ? ' (required)' : ''}`
    ),
    '',
    'OFFICIAL SOURCES (check dates before relying):',
    ...plan.relevantSources.map(
      (s) =>
        `  - ${s.title} | ${s.health.safeUrl || 'URL unavailable'} | Verified: ${s.lastVerifiedAt || 'missing'} | Status: ${s.health.effectiveStatus}`
    ),
    '',
    'USER-ENTERED TRACKER NOTES (NOT OFFICIALLY CONFIRMED):',
    ...(sorted.length
      ? sorted.map(
          (e) =>
            `  - ${e.eventDate} | ${e.actionType} | ${e.authority} | Ref: ${e.referenceAlias || 'none'} | ${e.status}`
        )
      : ['  (No tracker entries recorded)']),
    '',
    'Privacy reminder: Never write full Aadhaar, OTP, PIN, PAN, or full bank account numbers on shared copies.',
  ];
  return lines.join('\n');
}

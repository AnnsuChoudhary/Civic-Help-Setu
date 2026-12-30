/**
 * @file engine.js
 * @description Pure domain logic for Issue #7279:
 * - Source freshness & data-quality evaluation (transparently preserves
 *   missing, conflicting, aging, stale, expired, and unavailable states)
 * - Jurisdiction-aware authority & overlap routing (Municipal vs Development
 *   Authority vs Cantonment/NDMC vs Rural/Unlisted vs Heritage/Wetland/CRZ/Fire)
 * - Tailored privacy-conscious evidence checklist builder
 * - Neutral-language check, sanitized local follow-up/acknowledgement entry
 *   creation, redacted complaint draft preview, and safe JSON/CSV/TXT exports
 */

import {
  AGING_AFTER_DAYS,
  AREA_GOVERNANCE_TYPES,
  DEFAULT_REFERENCE_DATE,
  EXPIRED_AFTER_DAYS,
  FOLLOW_UP_STAGE_LABELS,
  RECORD_PROVENANCE_TYPES,
  STALE_AFTER_DAYS,
  daysBetweenIsoDates,
  isValidIsoDate,
  validateApproximateCoords,
  validateComplaintEntrySchema,
} from './schema.js';
import {
  CATALOG_METADATA,
  CONSTRUCTION_CONCERN_TYPES,
  EMERGENCY_CALLOUT,
  EVIDENCE_CHECKLIST,
  OFFICIAL_SOURCES,
  RULES_FEES_DEADLINES,
  STATE_PROFILES,
  ZONE_OVERLAP_FLAGS,
} from './catalog.js';
import {
  csvEscapeCell,
  detectAccusatoryLanguage,
  inspectEvidenceFileMeta,
  redactSensitiveText,
  safeOfficialHttpsUrl,
  sanitizePlainLine,
  validateAcknowledgementRef,
  validateMaskedReference,
} from './privacy.js';

const FRESHNESS_LABELS = Object.freeze({
  verified: 'Verified',
  aging: 'Aging (>90 days)',
  stale: 'Stale (>180 days)',
  expired: 'Expired (>365 days)',
  conflicting: 'Conflicting records',
  missing: 'Missing / Unverified',
  unavailable: 'Unavailable / No live API',
});

/**
 * Evaluates source freshness and data quality relative to a reference date.
 */
export function evaluateSourceFreshness(
  source,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'missing',
      label: FRESHNESS_LABELS.missing,
      ageDays: null,
      needsCaution: true,
      summary: 'Source record is missing or malformed.',
    };
  }

  const safeUrl = source.sourceUrl ? safeOfficialHttpsUrl(source.sourceUrl) : null;

  if (source.catalogStatus === 'unavailable') {
    return {
      status: 'unavailable',
      label: FRESHNESS_LABELS.unavailable,
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? daysBetweenIsoDates(source.lastVerifiedDate, referenceDate)
        : null,
      needsCaution: true,
      summary:
        'Live integration or public API endpoint is unavailable. Check status directly on the official portal or via RTI.',
    };
  }

  if (source.catalogStatus === 'conflicting') {
    return {
      status: 'conflicting',
      label: FRESHNESS_LABELS.conflicting,
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? daysBetweenIsoDates(source.lastVerifiedDate, referenceDate)
        : null,
      needsCaution: true,
      summary:
        'Conflicting or transitional official authority information noted. Verify directly with the active ward/circle office.',
    };
  }

  if (source.catalogStatus === 'missing' || !safeUrl) {
    return {
      status: 'missing',
      label: FRESHNESS_LABELS.missing,
      ageDays: null,
      needsCaution: true,
      summary:
        source.sourceUrl && !safeUrl
          ? 'Link blocked because it failed HTTPS or official-domain allowlist validation.'
          : 'No verified official URL is stored yet. Do not invent URLs; use the fallback office.',
    };
  }

  if (!isValidIsoDate(source.lastVerifiedDate)) {
    return {
      status: 'missing',
      label: FRESHNESS_LABELS.missing,
      ageDays: null,
      needsCaution: true,
      summary: 'Last-verified date is missing or invalid; treat details as unverified.',
    };
  }

  const ageDays = daysBetweenIsoDates(source.lastVerifiedDate, referenceDate);
  if (ageDays === null || ageDays < 0) {
    return {
      status: 'conflicting',
      label: FRESHNESS_LABELS.conflicting,
      ageDays,
      needsCaution: true,
      summary:
        'Verification date appears in the future relative to the reference date; verify manually.',
    };
  }

  if (ageDays > EXPIRED_AFTER_DAYS) {
    return {
      status: 'expired',
      label: FRESHNESS_LABELS.expired,
      ageDays,
      needsCaution: true,
      summary: `Last verified ${ageDays} days ago (>365 days). Re-verify directly before relying on this link.`,
    };
  }
  if (ageDays > STALE_AFTER_DAYS) {
    return {
      status: 'stale',
      label: FRESHNESS_LABELS.stale,
      ageDays,
      needsCaution: true,
      summary: `Last verified ${ageDays} days ago (>180 days). Confirm current rules with the authority.`,
    };
  }
  if (ageDays > AGING_AFTER_DAYS) {
    return {
      status: 'aging',
      label: FRESHNESS_LABELS.aging,
      ageDays,
      needsCaution: true,
      summary: `Last verified ${ageDays} days ago (>90 days). Check for portal updates or amended bye-laws.`,
    };
  }

  return {
    status: 'verified',
    label: FRESHNESS_LABELS.verified,
    ageDays,
    needsCaution: false,
    summary: `Verified ${ageDays} days ago on an allowlisted official HTTPS domain.`,
  };
}

/**
 * Enriches a source entry with computed freshness and validated HTTPS URL.
 */
export function enrichSource(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  return {
    ...source,
    safeUrl: source?.sourceUrl ? safeOfficialHttpsUrl(source.sourceUrl) : null,
    freshness: evaluateSourceFreshness(source, referenceDate),
  };
}

/**
 * Summarizes counts across all freshness statuses for UI health indicators.
 */
export function summarizeSourceHealth(
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const counts = {
    total: 0,
    verified: 0,
    aging: 0,
    stale: 0,
    expired: 0,
    conflicting: 0,
    missing: 0,
    unavailable: 0,
    cautionCount: 0,
  };
  for (const src of sources) {
    const freshness = evaluateSourceFreshness(src, referenceDate);
    counts.total += 1;
    counts[freshness.status] = (counts[freshness.status] || 0) + 1;
    if (freshness.needsCaution) counts.cautionCount += 1;
  }
  return counts;
}

/**
 * Links every rule, fee, eligibility note, and deadline row to an official source.
 */
export function buildLinkedRulesFeesDeadlines(
  referenceDate = DEFAULT_REFERENCE_DATE,
  sourceList = OFFICIAL_SOURCES,
) {
  const byId = new Map(sourceList.map((s) => [s.id, enrichSource(s, referenceDate)]));
  return RULES_FEES_DEADLINES.map((item) => {
    const source = byId.get(item.sourceId) || null;
    const effectiveStatus =
      item.status === 'missing' || item.status === 'unavailable' || item.status === 'conflicting'
        ? item.status
        : source?.freshness?.status || item.status || 'missing';
    return {
      ...item,
      effectiveStatus,
      source,
      safeUrl: source?.safeUrl || null,
    };
  });
}

/**
 * Filters enriched official sources by query, governance tier, and freshness status.
 */
export function filterOfficialSources({
  sources = OFFICIAL_SOURCES,
  query = '',
  tier = 'all',
  status = 'all',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const needle = sanitizePlainLine(query, 100).toLowerCase();
  return sources
    .map((src) => enrichSource(src, referenceDate))
    .filter((src) => {
      if (tier !== 'all' && src.tier !== tier) return false;
      if (status !== 'all' && src.freshness.status !== status) return false;
      if (!needle) return true;
      const haystack = [
        src.title,
        src.authority,
        src.jurisdiction,
        src.stateCode,
        src.kind,
        src.ruleVersion,
        src.caveat,
        src.fallbackOffice,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
}

/**
 * Tailors the privacy-safe evidence checklist to concern type, governance, and overlaps.
 */
export function buildEvidenceChecklist({
  concernTypeId = 'no_visible_permit_board',
  sanctionCertainty = 'unknown_uncertain',
  overlapIds = [],
} = {}) {
  const concern =
    CONSTRUCTION_CONCERN_TYPES.find((c) => c.id === concernTypeId) ||
    CONSTRUCTION_CONCERN_TYPES[0];
  const priorityIds = new Set(concern.suggestedEvidence || []);

  if (sanctionCertainty !== 'confirmed_no_public_record') {
    priorityIds.add('sanction_record_lookup');
    priorityIds.add('rti_plan_copy');
  }
  if (Array.isArray(overlapIds) && overlapIds.length > 0) {
    priorityIds.add('sanction_record_lookup');
  }
  priorityIds.add('ack_receipt_capture');

  return EVIDENCE_CHECKLIST.map((item) => ({
    ...item,
    isPriority: priorityIds.has(item.id),
  })).sort((a, b) => Number(b.isPriority) - Number(a.isPriority));
}

/**
 * Resolves competent primary and coordinating authorities while transparently
 * preserving jurisdiction ambiguity, transition notices, and missing portals.
 */
export function resolveCompetentAuthority({
  stateCode = 'DL',
  districtId = '',
  areaGovernanceType = 'municipal_corporation',
  concernTypeId = 'no_visible_permit_board',
  sanctionCertainty = 'unknown_uncertain',
  overlapIds = [],
  urgencyLevel = 'active_ongoing_work',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const state =
    STATE_PROFILES.find((s) => s.code === stateCode) ||
    STATE_PROFILES[STATE_PROFILES.length - 1];
  const district =
    state.districts.find((d) => d.id === districtId) || state.districts[0];
  const concern =
    CONSTRUCTION_CONCERN_TYPES.find((c) => c.id === concernTypeId) ||
    CONSTRUCTION_CONCERN_TYPES[0];
  const safeGovernance = AREA_GOVERNANCE_TYPES.includes(areaGovernanceType)
    ? areaGovernanceType
    : 'unknown_mixed';

  const sourceById = new Map(
    OFFICIAL_SOURCES.map((s) => [s.id, enrichSource(s, referenceDate)]),
  );

  const selectedSourceIds = new Set(state.primarySourceIds || []);
  selectedSourceIds.add('src_rti_online');
  selectedSourceIds.add('src_cpgrams');

  let primaryAuthority = state.primaryAuthority;
  let overlapAuthority = state.overlapAuthority;
  const uncertaintyFlags = [];

  if (safeGovernance === 'special_ndmc_cantonment') {
    if (state.code === 'DL' && district.id === 'dl-ndmc') {
      primaryAuthority = 'New Delhi Municipal Council (NDMC) — Architecture & Environs / Enforcement';
      selectedSourceIds.add('src_delhi_ndmc');
    } else {
      primaryAuthority = 'Notified Cantonment Board (via eChhawani PGR / CEO Cantonment Board)';
      selectedSourceIds.add('src_echhawani');
      uncertaintyFlags.push(
        'Verify whether the plot lies strictly inside a notified Cantonment boundary — neighbouring municipal corporations cannot enforce inside Cantonment limits.',
      );
    }
  } else if (safeGovernance === 'development_authority') {
    if (state.code === 'TN') {
      primaryAuthority = 'Chennai Metropolitan Development Authority (CMDA) — Enforcement Cell';
      selectedSourceIds.add('src_tn_cmda');
    } else if (state.code === 'DL') {
      primaryAuthority = 'Delhi Development Authority (DDA) / Special Task Force (STF)';
      selectedSourceIds.add('src_delhi_dda');
      selectedSourceIds.add('src_delhi_stf');
    } else {
      uncertaintyFlags.push(
        'Confirm whether building-plan enforcement sits with the Development Authority or has been handed over to the Municipal Corporation.',
      );
    }
  } else if (safeGovernance === 'panchayat_rural') {
    primaryAuthority = 'Local Gram Panchayat Secretary / Town Panchayat / District Town & Country Planning Office';
    selectedSourceIds.add('src_unlisted_rural_missing');
    uncertaintyFlags.push(
      'Rural/panchayat building-permission portals vary widely by state; no single national portal URL is verified here.',
    );
  } else if (safeGovernance === 'unknown_mixed') {
    uncertaintyFlags.push(
      'Area governance type is uncertain. Confirm ward/plot jurisdiction with the local municipal counter or District Collectorate before submitting.',
    );
  }

  if (state.code === 'KA') {
    uncertaintyFlags.push(
      'Conflicting/transitional authority naming exists in Bengaluru (BBMP → Greater Bengaluru Authority). Confirm the active ward AEE (Town Planning) office directly.',
    );
  }
  if (state.code === 'OTHER') {
    uncertaintyFlags.push(
      'No state-specific portal URL is verified in this catalog for this jurisdiction. Use the local office or District Collectorate rather than guessing a URL.',
    );
  }
  if (sanctionCertainty === 'unknown_uncertain') {
    uncertaintyFlags.push(
      'Sanction-plan status is unknown. Check public permit notices or ask the authority to verify whether an approved plan exists before characterizing it as unauthorized.',
    );
  } else if (sanctionCertainty === 'partial_or_disputed_record') {
    uncertaintyFlags.push(
      'Records appear partial or disputed. Request certified copies / inspection notes (including via RTI) instead of assuming non-compliance.',
    );
  }

  const activeOverlaps = ZONE_OVERLAP_FLAGS.filter(
    (flag) => Array.isArray(overlapIds) && overlapIds.includes(flag.id),
  );
  if (activeOverlaps.length > 0) {
    const overlapLabels = activeOverlaps.map((o) => o.coordinatingAuthority).join('; ');
    overlapAuthority = `${overlapAuthority} | Zone overlap(s): ${overlapLabels}`;
    for (const ov of activeOverlaps) {
      uncertaintyFlags.push(`${ov.label}: ${ov.guidance}`);
      for (const sid of ov.sourceIds) {
        selectedSourceIds.add(sid);
      }
    }
  }

  const recommendedSources = [...selectedSourceIds]
    .map((id) => sourceById.get(id))
    .filter(Boolean);

  const routingMode =
    sanctionCertainty !== 'confirmed_no_public_record' ||
    safeGovernance === 'unknown_mixed' ||
    state.code === 'KA' ||
    state.code === 'OTHER'
      ? 'verify_sanction_first'
      : 'standard_complaint_prep';

  const emergency =
    urgencyLevel === 'immediate_collapse_hazard' ? EMERGENCY_CALLOUT : null;

  const evidenceChecklist = buildEvidenceChecklist({
    concernTypeId: concern.id,
    sanctionCertainty,
    overlapIds: activeOverlaps.map((o) => o.id),
  });

  const nextSteps = emergency
    ? [
        'Move to a safe distance from falling debris, leaning walls, or open excavation.',
        'Call 112 (Emergency Response) or 101 (Fire Service) immediately.',
        'After safety is secured, log a neutral factual report with the competent municipal control room.',
      ]
    : routingMode === 'verify_sanction_first'
      ? [
          `Confirm active jurisdiction with ${primaryAuthority}.`,
          'Check for a displayed permit board or municipal sanction-plan approval notice before alleging any deviation.',
          'Document neutral, public-road observations only and strip EXIF/personal data from photos.',
          'Submit directly on the official verified channel (or written counter for stamped acknowledgement), never via Civic Help Setu.',
          'Record a masked acknowledgement reference locally and consider an RTI request if plan records remain unclear.',
        ]
      : [
          `Prepare a neutral, factual complaint packet addressed to ${primaryAuthority}.`,
          'Attach only public-vantage evidence (faces, minors, plates, and EXIF metadata removed).',
          'Submit directly through the official verified portal/helpline or ward counter and obtain a receipt/docket number.',
          'Track the masked acknowledgement date locally and follow up or escalate if no official update appears.',
        ];

  return {
    state,
    district,
    concern,
    areaGovernanceType: safeGovernance,
    sanctionCertainty,
    urgencyLevel,
    routingMode,
    primaryAuthority,
    overlapAuthority,
    activeOverlaps,
    routingNote: state.routingNote,
    neutralObservationTemplate: concern.neutralPrompt,
    uncertaintyFlags,
    recommendedSources,
    evidenceChecklist,
    nextSteps,
    emergency,
    violationDeclared: false,
    catalogRuleVersion: CATALOG_METADATA.ruleVersion,
    lastCatalogReviewDate: CATALOG_METADATA.lastCatalogReviewDate,
  };
}

/**
 * Validates, redacts, and builds a sanitized local follow-up/acknowledgement entry.
 * Forces `officiallyConfirmed: false` and `violationDeclared: false`.
 */
export function createSanitizedFollowUpEntry(
  rawInput,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const refCheck = validateMaskedReference(rawInput?.maskedRef);
  const ackCheck = validateAcknowledgementRef(rawInput?.acknowledgementRef);
  const coordCheck = validateApproximateCoords(rawInput?.approxCoords);

  const locationRedaction = redactSensitiveText(
    sanitizePlainLine(rawInput?.publicLocationLabel, 140),
  );
  const districtRedaction = redactSensitiveText(
    sanitizePlainLine(rawInput?.districtLabel, 100),
  );
  const channelRedaction = redactSensitiveText(
    sanitizePlainLine(rawInput?.officialChannelUsed, 120),
  );
  const notesRedaction = redactSensitiveText(
    sanitizePlainLine(rawInput?.observationNotes, 900),
  );

  const neutralityCheck = detectAccusatoryLanguage(
    `${locationRedaction.sanitized} ${notesRedaction.sanitized}`,
  );

  const allRedactions = [
    ...locationRedaction.detected,
    ...districtRedaction.detected,
    ...channelRedaction.detected,
    ...notesRedaction.detected,
  ];

  const evidenceMeta = Array.isArray(rawInput?.evidenceMeta)
    ? rawInput.evidenceMeta
        .slice(0, 10)
        .map((item) => {
          const check = inspectEvidenceFileMeta(item);
          if (!check.valid) return null;
          return {
            id: sanitizePlainLine(item.id || `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 40),
            category: sanitizePlainLine(item.category || 'exterior_photo', 32),
            name: check.sanitizedName,
            mimeType: check.mimeType,
            sizeBytes: check.sizeBytes,
            note: redactSensitiveText(sanitizePlainLine(item.note, 200)).sanitized,
          };
        })
        .filter(Boolean)
    : [];

  const candidate = {
    id:
      sanitizePlainLine(rawInput?.id, 64) ||
      `uc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    maskedRef: refCheck.value,
    stateCode: sanitizePlainLine(rawInput?.stateCode, 8).toUpperCase(),
    districtLabel: districtRedaction.sanitized,
    areaGovernanceType: sanitizePlainLine(
      rawInput?.areaGovernanceType || 'municipal_corporation',
      40,
    ),
    issueTypeId: sanitizePlainLine(
      rawInput?.issueTypeId || 'no_visible_permit_board',
      48,
    ),
    sanctionCertainty: sanitizePlainLine(
      rawInput?.sanctionCertainty || 'unknown_uncertain',
      40,
    ),
    stageId: sanitizePlainLine(rawInput?.stageId || 'observation_logged', 40),
    observedDate: sanitizePlainLine(rawInput?.observedDate || referenceDate, 10),
    submittedDate: sanitizePlainLine(rawInput?.submittedDate || '', 10),
    followUpDueDate: sanitizePlainLine(rawInput?.followUpDueDate || '', 10),
    publicLocationLabel: locationRedaction.sanitized,
    approxCoords: coordCheck.valid ? coordCheck.value : String(rawInput?.approxCoords ?? '').trim(),
    officialChannelUsed: channelRedaction.sanitized,
    acknowledgementRef: ackCheck.value,
    observationNotes: notesRedaction.sanitized,
    evidenceMeta,
    provenance: RECORD_PROVENANCE_TYPES.USER_ENTERED,
    isIllustrativeSample: false,
    officiallyConfirmed: false,
    violationDeclared: false,
  };

  const schemaCheck = validateComplaintEntrySchema(candidate);
  const errors = { ...schemaCheck.errors };
  if (!refCheck.valid) errors.maskedRef = refCheck.error;
  if (!ackCheck.valid) errors.acknowledgementRef = ackCheck.error;
  if (!coordCheck.valid) errors.approxCoords = coordCheck.error;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    entry: Object.keys(errors).length === 0 ? candidate : null,
    redactionCount: allRedactions.reduce((sum, item) => sum + item.count, 0),
    redactions: allRedactions,
    neutralityCheck,
  };
}

/**
 * Generates a neutral, redacted complaint summary suitable for copy-pasting
 * into an official portal or written ward-office representation.
 */
export function buildRedactedComplaintDraft(entry) {
  if (!entry) return '';
  const state = STATE_PROFILES.find((s) => s.code === entry.stateCode);
  const concern = CONSTRUCTION_CONCERN_TYPES.find((c) => c.id === entry.issueTypeId);
  const stageLabel = FOLLOW_UP_STAGE_LABELS[entry.stageId] || entry.stageId;
  const safeNotes = redactSensitiveText(entry.observationNotes || '').sanitized;
  const evidenceLines =
    Array.isArray(entry.evidenceMeta) && entry.evidenceMeta.length > 0
      ? entry.evidenceMeta
          .map((e) => `  - [${e.category}] ${e.name} (${e.mimeType})${e.note ? ` — ${e.note}` : ''}`)
          .join('\n')
      : '  - None recorded (add redacted public-road photos directly in the official portal)';

  return [
    'STATUS: NOT SUBMITTED BY CIVIC HELP SETU — LOCAL DRAFT / RECORD ONLY',
    'LEGAL NOTE: NO VIOLATION DECLARED. Requesting verification & inspection by the competent authority.',
    entry.isIllustrativeSample
      ? 'DATA PROVENANCE: SYNTHETIC ILLUSTRATIVE SAMPLE (DO NOT SUBMIT)'
      : 'DATA PROVENANCE: User-entered local preparation note (unverified)',
    '',
    `Local Masked Ref: ${entry.maskedRef}`,
    `Jurisdiction: ${state ? state.name : entry.stateCode}${entry.districtLabel ? ` — ${entry.districtLabel}` : ''}`,
    `Governance Type: ${entry.areaGovernanceType}`,
    `Current Stage: ${stageLabel}`,
    `Observed Concern: ${concern ? concern.label : entry.issueTypeId}`,
    `Sanction-Plan Status: ${entry.sanctionCertainty}`,
    `Observed Date: ${entry.observedDate}`,
    `Public Location / Landmark: ${entry.publicLocationLabel}`,
    `Approx. Rounded Coords (optional): ${entry.approxCoords || 'Not recorded'}`,
    `External Channel Used: ${entry.officialChannelUsed || 'Not yet submitted'}`,
    `Submission Date: ${entry.submittedDate || 'Not yet submitted'}`,
    `Masked Acknowledgement Ref: ${entry.acknowledgementRef || 'None recorded'}`,
    `Follow-Up Reminder Date: ${entry.followUpDueDate || 'Not set'}`,
    '',
    'Factual Observations (Neutral & Redacted):',
    safeNotes || '(No observation notes added.)',
    '',
    'Evidence Metadata Checklist (files are NOT stored or uploaded here):',
    evidenceLines,
    '',
    'Request:',
    'Kindly verify the applicable building sanction/permit records for the public location noted above and, if warranted after inspection by the competent authority, take appropriate action under applicable municipal/planning laws.',
  ].join('\n');
}

export function exportEntriesAsJson(entries = []) {
  return JSON.stringify(
    {
      exportedBy: 'Civic Help Setu (independent informational platform)',
      status: 'NOT SUBMITTED — LOCAL RECORDS ONLY — NO VIOLATION DECLARED',
      issueRef: CATALOG_METADATA.issueRef,
      ruleVersion: CATALOG_METADATA.ruleVersion,
      exportedAt: new Date().toISOString(),
      entries: entries.map((e) => ({
        ...e,
        officiallyConfirmed: false,
        violationDeclared: false,
      })),
    },
    null,
    2,
  );
}

export function exportEntriesAsCsv(entries = []) {
  const headers = [
    'maskedRef',
    'provenance',
    'stateCode',
    'districtLabel',
    'areaGovernanceType',
    'issueTypeId',
    'sanctionCertainty',
    'stageId',
    'observedDate',
    'submittedDate',
    'acknowledgementRef',
    'followUpDueDate',
    'publicLocationLabel',
    'approxCoords',
    'officialChannelUsed',
    'observationNotes',
    'evidenceCount',
    'officiallyConfirmed',
    'violationDeclared',
  ];
  const rows = [headers.map(csvEscapeCell).join(',')];
  for (const e of entries) {
    rows.push(
      [
        e.maskedRef,
        e.provenance,
        e.stateCode,
        e.districtLabel,
        e.areaGovernanceType,
        e.issueTypeId,
        e.sanctionCertainty,
        e.stageId,
        e.observedDate,
        e.submittedDate,
        e.acknowledgementRef,
        e.followUpDueDate,
        e.publicLocationLabel,
        e.approxCoords,
        e.officialChannelUsed,
        e.observationNotes,
        Array.isArray(e.evidenceMeta) ? e.evidenceMeta.length : 0,
        false,
        false,
      ]
        .map(csvEscapeCell)
        .join(','),
    );
  }
  return rows.join('\n');
}

export function exportEntriesAsText(entries = []) {
  if (!entries.length) {
    return 'No local follow-up records to export.';
  }
  return entries.map((e) => buildRedactedComplaintDraft(e)).join('\n\n---\n\n');
}

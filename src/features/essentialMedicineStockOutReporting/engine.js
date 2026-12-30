/**
 * @file engine.js
 * @description Pure deterministic workflow engine for Essential Medicine
 * Availability and Public Hospital Stock-Out Reporting (#6932): source
 * freshness evaluation, multi-tier jurisdiction routing, checklist progress,
 * privacy-safe draft & correction builders, filtering, and safe exports.
 */

import {
  CATEGORY_OPTIONS,
  ESCALATION_LADDER,
  FACILITY_TIER_OPTIONS,
  LOCAL_BODY_OPTIONS,
  MEDICINE_LIST_LAYERS,
  OFFICIAL_SOURCES,
  PROCESS_STAGES,
  STATE_PROFILES,
} from './catalog.js';
import {
  detectClinicalAdviceRequest,
  detectSensitivePatterns,
  escapeCsvCell,
  safeDisplayUrl,
  safeHttpsUrl,
  sanitizeMedicineNote,
  sanitizePlainLine,
} from './privacy.js';
import {
  AGING_THRESHOLD_DAYS,
  DATA_KINDS,
  DATA_QUALITY_STATUSES,
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  NON_CLINICAL_BOUNDARIES,
  RULE_VERSION,
  STALE_THRESHOLD_DAYS,
  validateCorrectionReport,
  validateDecisionInput,
} from './schema.js';

const FRESHNESS_LABELS = Object.freeze({
  fresh: 'Verified & Fresh',
  aging: 'Aging (Review Soon)',
  stale: 'Stale (>180 Days)',
  future_dated: 'Future-Dated (Check)',
  unverified: 'Unverified Date',
  conflicting: 'Conflicting Records',
  unavailable: 'Unavailable / Non-HTTPS',
  superseded: 'Superseded Circular',
});

function toUtcDayNumber(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function diffCalendarDays(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  return toUtcDayNumber(toIso) - toUtcDayNumber(fromIso);
}

/**
 * Evaluates source freshness and link safety transparently against referenceDate.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source || typeof source !== 'object') {
    return {
      status: DATA_QUALITY_STATUSES.UNAVAILABLE,
      label: FRESHNESS_LABELS.unavailable,
      ageDays: null,
      isActionable: false,
      warning: 'Source record is missing or malformed.',
    };
  }

  const verifiedUrl = safeHttpsUrl(source.sourceUrl);
  if (source.overrideStatus === DATA_QUALITY_STATUSES.UNAVAILABLE || !verifiedUrl) {
    return {
      status: DATA_QUALITY_STATUSES.UNAVAILABLE,
      label: FRESHNESS_LABELS.unavailable,
      ageDays: null,
      isActionable: false,
      warning: !verifiedUrl
        ? 'Source link rejected because it is not a valid HTTPS URL.'
        : 'Source is marked unavailable. Verify directly at the hospital counter or state portal.',
    };
  }

  if (source.overrideStatus === DATA_QUALITY_STATUSES.CONFLICTING) {
    return {
      status: DATA_QUALITY_STATUSES.CONFLICTING,
      label: FRESHNESS_LABELS.conflicting,
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? diffCalendarDays(source.lastVerifiedDate, referenceDate)
        : null,
      isActionable: false,
      warning:
        'Conflicting source information detected. Do not guess — confirm the active edition directly with the hospital Medical Superintendent or State Health Dept.',
    };
  }

  if (source.overrideStatus === DATA_QUALITY_STATUSES.SUPERSEDED) {
    return {
      status: DATA_QUALITY_STATUSES.SUPERSEDED,
      label: FRESHNESS_LABELS.superseded,
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? diffCalendarDays(source.lastVerifiedDate, referenceDate)
        : null,
      isActionable: false,
      warning: 'Superseded by a newer edition. Do not rely on this circular for current rules.',
    };
  }

  if (!source.lastVerifiedDate || !isValidIsoDate(source.lastVerifiedDate)) {
    return {
      status: DATA_QUALITY_STATUSES.UNVERIFIED,
      label: FRESHNESS_LABELS.unverified,
      ageDays: null,
      isActionable: false,
      warning: 'No valid last-verified date recorded. Treat as unverified until reviewed.',
    };
  }

  const effectiveRef = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const ageDays = diffCalendarDays(source.lastVerifiedDate, effectiveRef);

  if (ageDays < 0) {
    return {
      status: DATA_QUALITY_STATUSES.FUTURE_DATED,
      label: FRESHNESS_LABELS.future_dated,
      ageDays,
      isActionable: false,
      warning: `Verification date (${source.lastVerifiedDate}) is ahead of reference date (${effectiveRef}).`,
    };
  }

  if (ageDays > STALE_THRESHOLD_DAYS) {
    return {
      status: DATA_QUALITY_STATUSES.STALE,
      label: FRESHNESS_LABELS.stale,
      ageDays,
      isActionable: true,
      warning: `Last verified ${ageDays} days ago (threshold ${STALE_THRESHOLD_DAYS} days). Re-verify on the official portal before relying on it.`,
    };
  }

  if (ageDays > AGING_THRESHOLD_DAYS) {
    return {
      status: DATA_QUALITY_STATUSES.AGING,
      label: FRESHNESS_LABELS.aging,
      ageDays,
      isActionable: true,
      warning: `Last verified ${ageDays} days ago (review recommended after ${AGING_THRESHOLD_DAYS} days).`,
    };
  }

  return {
    status: DATA_QUALITY_STATUSES.FRESH,
    label: FRESHNESS_LABELS.fresh,
    ageDays,
    isActionable: true,
    warning: '',
  };
}

export function enrichSource(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const freshness = evaluateSourceFreshness(source, referenceDate);
  const safeUrl =
    freshness.status === DATA_QUALITY_STATUSES.UNAVAILABLE
      ? ''
      : safeDisplayUrl(source.sourceUrl);
  return {
    ...source,
    safeUrl,
    freshness,
  };
}

function getSourceMap(sources, referenceDate) {
  const map = new Map();
  for (const src of sources) {
    map.set(src.id, enrichSource(src, referenceDate));
  }
  return map;
}

/**
 * Pure deterministic jurisdiction-aware workflow resolver.
 */
export function resolveMedicineWorkflow(
  input,
  referenceDate = DEFAULT_REFERENCE_DATE,
  sources = OFFICIAL_SOURCES,
) {
  const validStateIds = STATE_PROFILES.map((s) => s.id);
  const validation = validateDecisionInput(input, validStateIds);
  if (!validation.valid) {
    return {
      valid: false,
      errors: validation.errors,
      boundaries: NON_CLINICAL_BOUNDARIES,
    };
  }

  const stateProfile =
    STATE_PROFILES.find((s) => s.id === input.stateId) ||
    STATE_PROFILES.find((s) => s.id === 'other_india');
  const facilityMeta = FACILITY_TIER_OPTIONS.find((f) => f.id === input.facilityTier);
  const categoryMeta = CATEGORY_OPTIONS.find((c) => c.id === input.categoryId);
  const localBodyMeta = LOCAL_BODY_OPTIONS.find((l) => l.id === input.localBodyType);

  const sourceMap = getSourceMap(sources, referenceDate);
  const pickedIds = new Set(stateProfile.sourceIds);
  pickedIds.add('src-mohfw');
  pickedIds.add('src-cdsco');

  if (input.categoryId === 'vertical_programme_shortage' || input.facilityTier === 'vertical_programme_clinic') {
    pickedIds.add('src-ntep');
    pickedIds.add('src-naco');
    pickedIds.add('src-nhm-fdsi');
  }
  if (input.categoryId === 'price_overcharging_boundary') {
    pickedIds.add('src-nppa');
    pickedIds.add('src-nppa-ipdms');
    pickedIds.add('src-dop');
    pickedIds.add('src-ejagriti');
  }
  if (input.categoryId === 'outside_purchase_pressure') {
    pickedIds.add('src-janaushadhi');
    pickedIds.add('src-pmjay');
  }
  if (input.categoryId === 'quality_or_adverse_concern') {
    pickedIds.add('src-cdsco');
    pickedIds.add('src-dvdms');
  }
  if (input.categoryId === 'counter_record_mismatch') {
    pickedIds.add('src-dvdms');
    pickedIds.add('src-edge-conflicting-edl');
  }
  if (input.isCentralHospital) {
    pickedIds.add('src-cpgrams');
  }

  const relevantSources = Array.from(pickedIds)
    .map((id) => sourceMap.get(id))
    .filter(Boolean);

  const outdatedOrConflictingNotices = relevantSources
    .filter((s) =>
      [
        DATA_QUALITY_STATUSES.STALE,
        DATA_QUALITY_STATUSES.AGING,
        DATA_QUALITY_STATUSES.CONFLICTING,
        DATA_QUALITY_STATUSES.UNAVAILABLE,
        DATA_QUALITY_STATUSES.SUPERSEDED,
        DATA_QUALITY_STATUSES.UNVERIFIED,
        DATA_QUALITY_STATUSES.FUTURE_DATED,
      ].includes(s.freshness.status),
    )
    .map((s) => ({
      sourceId: s.id,
      title: s.title,
      status: s.freshness.status,
      label: s.freshness.label,
      warning: s.freshness.warning,
      dataKind: s.dataKind,
    }));

  const isPricingBoundary = input.categoryId === 'price_overcharging_boundary';
  const isVertical =
    input.categoryId === 'vertical_programme_shortage' ||
    input.facilityTier === 'vertical_programme_clinic';
  const isLocalUlb = input.facilityTier === 'ulb_clinic';
  const isCentralHospital = Boolean(input.isCentralHospital);

  let primaryAuthority;
  if (isPricingBoundary) {
    primaryAuthority = {
      tier: 'central',
      name: 'National Pharmaceutical Pricing Authority (NPPA) & State Drugs Controller',
      reason:
        'Retail pharmacy overcharging above DPCO ceiling price is distinct from a free public-hospital dispensary stock-out. Use NPPA Pharma Sahi Daam / IPDMS and retain an itemised bill.',
    };
  } else if (isCentralHospital) {
    primaryAuthority = {
      tier: 'central',
      name: 'Central Hospital Medical Superintendent & CPGRAMS (MoHFW)',
      reason:
        'Central government hospitals (e.g., AIIMS, Safdarjung, RML, ESIC/CGHS/Railway facilities) follow Union procurement and CPGRAMS escalation rather than state health portals.',
    };
  } else if (isVertical) {
    primaryAuthority = {
      tier: 'central',
      name: 'District TB / ART / Maternal Programme Officer (with Central Technical Division)',
      reason:
        'Vertical programmes (NTEP TB: 1800-11-6666, NACP ART: 1097, JSSK) run dedicated supply chains alongside state warehouses.',
    };
  } else if (isLocalUlb) {
    primaryAuthority = {
      tier: 'local_body',
      name: `${localBodyMeta.label} Health Officer / ULB Clinic In-Charge`,
      reason:
        'Municipal / ward clinics are often financed or operated by the local body independently of state medical-college or DHS portals.',
    };
  } else {
    primaryAuthority = {
      tier: 'district',
      name: stateProfile.districtAuthority,
      reason: `For ${facilityMeta.label} in ${stateProfile.name}, start at the hospital counter/Medical Superintendent and escalate to ${stateProfile.districtAuthority} and ${stateProfile.procurementBody}.`,
    };
  }

  const tierResponsibilities = [
    {
      tier: 'central',
      title: 'Central / Union Role',
      summary: isPricingBoundary
        ? 'NPPA enforces DPCO ceiling prices; Department of Pharmaceuticals oversees PMBJP Jan Aushadhi retail kendras.'
        : 'MoHFW/CDSCO notify NLEM and quality standards; NHM FDSI co-funds state drug supply; DVDMS/NTEP/NACP/JSSK run national platforms and vertical programmes.',
    },
    {
      tier: 'state',
      title: `State / UT Role (${stateProfile.name})`,
      summary: `${stateProfile.procurementBody} — ${stateProfile.programmeName}. Rule version: ${stateProfile.ruleVersion}.`,
    },
    {
      tier: 'district',
      title: 'District & Hospital Role',
      summary: `${stateProfile.districtAuthority}. Manages district drug warehouse indents, Rogi Kalyan Samiti (RKS) / HMC local-gap review, and Medical Superintendent escalations.`,
    },
    {
      tier: 'local_body',
      title: `Local Body Role (${localBodyMeta.label})`,
      summary: stateProfile.localBodyNote,
    },
  ];

  const nextSteps = [];
  if (input.isUrgentClinicalNeed) {
    nextSteps.push(
      'Immediate safety first: Civic Help Setu cannot supply medicines, recommend substitutes, or dispatch emergency care. Contact the prescribing Medical Officer, go to the nearest emergency department, or call 112 for life-threatening emergencies.',
    );
  }
  if (input.hasWrittenNaSlip) {
    nextSteps.push(
      'Keep your dated NA ("Not Available") endorsement safe (cover personal/patient IDs before sharing) and present it to the Medical Superintendent / RKS desk.',
    );
  } else if (!isPricingBoundary) {
    nextSteps.push(
      'Ask at the hospital pharmacy counter for the generic (INN) name confirmation and a dated "Not Available (NA)" endorsement before escalating.',
    );
  }
  if (input.categoryId === 'outside_tier_confusion') {
    nextSteps.push(
      'Check the displayed tier-specific formulary at the facility: an item listed on NLEM may legitimately be stocked only at a CHC, District Hospital, or Medical College rather than a Sub-Centre/PHC.',
    );
  } else if (input.categoryId === 'outside_purchase_pressure') {
    nextSteps.push(
      'Ask whether the item is authorised on this facility’s free formulary. Do not accept undocumented instructions to buy outside; request written confirmation if unavailable. Note that PMBJP Jan Aushadhi and hospital FPMS shops are subsidised retail, not free entitlements.',
    );
  } else if (input.categoryId === 'price_overcharging_boundary') {
    nextSteps.push(
      'Retain the itemised pharmacy bill showing batch, strength, and MRP, then verify the ceiling price on NPPA / Pharma Sahi Daam before raising an overcharging complaint.',
    );
  } else if (input.categoryId === 'quality_or_adverse_concern') {
    nextSteps.push(
      'Do not take a suspect medicine or substitute it yourself — return to the prescribing Medical Officer / pharmacist immediately and preserve original packaging for State Drugs Control / CDSCO inspection.',
    );
  } else if (input.categoryId === 'counter_record_mismatch') {
    nextSteps.push(
      'Note the date displayed on the wall board or portal vs what the counter reported, without photographing other patients, and raise it with the Medical Superintendent.',
    );
  } else if (input.categoryId === 'na_slip_denied') {
    nextSteps.push(
      'Calmly request the Pharmacist-in-Charge or Medical Officer on duty to record the date and generic item status in the grievance/suggestion register.',
    );
  }
  nextSteps.push(
    `If unresolved at the facility, escalate to ${stateProfile.districtAuthority} and then to the official state grievance portal${isCentralHospital ? ' / CPGRAMS' : ''}.`,
  );

  const escalationChain = ESCALATION_LADDER.map((step) => ({
    ...step,
    source: sourceMap.get(step.sourceId) || null,
  }));

  return {
    valid: true,
    errors: [],
    ruleVersion: RULE_VERSION,
    referenceDate,
    jurisdictionGap: !stateProfile.hasOfficialStatePortal,
    stateProfile,
    facilityMeta,
    categoryMeta,
    localBodyMeta,
    liveStockStatus: 'unavailable',
    liveStockNotice:
      'Live hospital shelf stock is UNAVAILABLE on Civic Help Setu. Confirm stock directly at the dispensary counter or official state DVDMS/portal.',
    primaryAuthority,
    tierResponsibilities,
    layerGuidance: MEDICINE_LIST_LAYERS,
    urgentSafetyBanner: Boolean(input.isUrgentClinicalNeed || categoryMeta.urgency === 'priority'),
    outdatedOrConflictingNotices,
    nextSteps,
    processStages: PROCESS_STAGES,
    relevantSources,
    escalationChain,
    boundaries: NON_CLINICAL_BOUNDARIES,
  };
}

export function calculateChecklistProgress(checkedIds = [], items = []) {
  const validIds = new Set(items.map((item) => item.id));
  const completedCount = checkedIds.filter((id) => validIds.has(id)).length;
  const requiredItems = items.filter((item) => !item.optional);
  const completedRequired = requiredItems.filter((item) => checkedIds.includes(item.id)).length;
  const totalCount = items.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return {
    completedCount,
    totalCount,
    completedRequired,
    totalRequired: requiredItems.length,
    percent,
    readyToEscalate: requiredItems.length > 0 && completedRequired === requiredItems.length,
  };
}

/**
 * Generates a privacy-sanitized plain-text stock-out enquiry / grievance draft.
 * Automatically flags any medication-substitution or dosage-change requests.
 */
export function buildSanitizedReportDraft(routeInput, routeResult, rawNotes = '') {
  const sensitiveWarnings = detectSensitivePatterns(rawNotes);
  const clinicalCheck = detectClinicalAdviceRequest(rawNotes);
  const cleanNotes = sanitizeMedicineNote(rawNotes, { max: 800, multiline: true });
  const safeObservedDate = isValidIsoDate(routeInput?.observedDate)
    ? routeInput.observedDate
    : DEFAULT_REFERENCE_DATE;

  const lines = [
    'PUBLIC HOSPITAL ESSENTIAL MEDICINE STOCK-OUT ENQUIRY DRAFT',
    '(Informational preparation only — NOT submitted by Civic Help Setu)',
    '----------------------------------------------------------------',
    `Date observed: ${safeObservedDate}`,
    `State / UT: ${routeResult?.stateProfile?.name || sanitizePlainLine(routeInput?.stateId, 40)}`,
    `Facility tier: ${routeResult?.facilityMeta?.label || sanitizePlainLine(routeInput?.facilityTier, 60)}`,
    `Local body context: ${routeResult?.localBodyMeta?.label || sanitizePlainLine(routeInput?.localBodyType, 60)}`,
    `Category: ${routeResult?.categoryMeta?.label || sanitizePlainLine(routeInput?.categoryId, 80)}`,
    `Written NA slip issued: ${routeInput?.hasWrittenNaSlip ? 'Yes (keep copy locally)' : 'No / Pending'}`,
    `Primary authority to verify: ${routeResult?.primaryAuthority?.name || 'CMHO / Hospital Superintendent'}`,
    `Rule version: ${routeResult?.ruleVersion || RULE_VERSION}`,
    '',
    'Request (non-clinical, factual):',
    'Please confirm whether the prescribed generic (INN) medicine is included in this facility tier’s authorised Essential Drugs List / formulary, its current availability status, and—if temporarily out of stock—issue a dated "Not Available (NA)" endorsement and share the expected replenishment channel.',
    '',
    'Summary notes (auto-redacted for privacy):',
    cleanNotes || '[No extra notes added — do not enter patient names, Aadhaar, ABHA, phone numbers, or diagnoses.]',
    '',
    'Official reference links (strip query strings):',
    ...(routeResult?.relevantSources || [])
      .filter((s) => s.safeUrl)
      .slice(0, 5)
      .map((s) => `- ${s.title}: ${s.safeUrl} (verified: ${s.lastVerifiedDate || 'pending'})`),
    '',
    'Disclaimer: Civic Help Setu does not confirm live stock, recommend medicine substitutes or dosage changes, submit grievances, or guarantee outcomes. Clinical questions must go directly to the prescribing Medical Officer.',
  ];

  return {
    draftText: lines.join('\n'),
    redactedNotes: cleanNotes,
    sensitiveWarnings,
    clinicalAdviceBlocked: clinicalCheck.flagged,
    clinicalCategories: clinicalCheck.matchedCategories,
  };
}

/**
 * Generates a privacy-sanitized Markdown issue draft for reporting outdated,
 * conflicting, or missing source records in this guide.
 */
export function buildCorrectionReportDraft(formInput) {
  const validation = validateCorrectionReport(formInput);
  if (!validation.valid) {
    return {
      valid: false,
      errors: validation.errors,
      markdown: '',
      sensitiveWarnings: [],
    };
  }

  const rawSummary = String(formInput.summary || '');
  const sensitiveWarnings = detectSensitivePatterns(rawSummary);
  const cleanSummary = sanitizeMedicineNote(rawSummary, { max: 900, multiline: true });
  const safeSuggested = formInput.suggestedUrl ? safeDisplayUrl(formInput.suggestedUrl) : '';
  const stateLabel =
    STATE_PROFILES.find((s) => s.id === formInput.stateId)?.name ||
    sanitizePlainLine(formInput.stateId, 40);

  const markdown = [
    `### Data / Source Correction Report — Issue #6932`,
    `- **Issue type:** ${sanitizePlainLine(formInput.issueType, 40)}`,
    `- **Geography / Scope:** ${stateLabel}`,
    `- **Affected source ID:** ${sanitizePlainLine(formInput.sourceId || 'not_specified', 60)}`,
    `- **Suggested official HTTPS URL:** ${safeSuggested || 'Not provided'}`,
    `- **Rule version reviewed:** ${RULE_VERSION}`,
    '',
    '#### Discrepancy summary (auto-redacted)',
    cleanSummary,
    '',
    '_Prepared locally in Civic Help Setu. Verify no personal, patient, or medical details are included before submitting publicly._',
  ].join('\n');

  return {
    valid: true,
    errors: [],
    markdown,
    sensitiveWarnings,
  };
}

export function filterOfficialSources(
  sources = OFFICIAL_SOURCES,
  filters = {},
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const query = sanitizePlainLine(filters.query || '', 80).toLowerCase();
  const tier = filters.tier || 'all';
  const status = filters.status || 'all';
  const includeIllustrative = filters.includeIllustrative !== false;

  return sources
    .map((src) => enrichSource(src, referenceDate))
    .filter((src) => {
      if (!includeIllustrative && src.dataKind === DATA_KINDS.ILLUSTRATIVE_EDGE_CASE) {
        return false;
      }
      if (tier !== 'all' && src.tier !== tier) return false;
      if (status !== 'all' && src.freshness.status !== status) return false;
      if (query) {
        const haystack = `${src.title} ${src.authority} ${src.geography} ${src.notes || ''} ${(src.tags || []).join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
}

export function filterFollowUpEntries(entries = [], filters = {}) {
  const query = sanitizePlainLine(filters.query || '', 80).toLowerCase();
  const statusId = filters.statusId || 'all';
  const stateId = filters.stateId || 'all';

  return entries.filter((entry) => {
    if (statusId !== 'all' && entry.statusId !== statusId) return false;
    if (stateId !== 'all' && entry.stateId !== stateId) return false;
    if (query) {
      const haystack = `${entry.shortLabel} ${entry.notes || ''} ${entry.stateId} ${entry.facilityTier}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function summarizeFollowUps(entries = []) {
  const summary = {
    total: entries.length,
    open: 0,
    resolved: 0,
    illustrative: 0,
  };
  for (const entry of entries) {
    if (entry.provenance === 'illustrative_sample') summary.illustrative += 1;
    if (entry.statusId === 'resolved_restocked' || entry.statusId === 'closed_unresolved') {
      summary.resolved += 1;
    } else {
      summary.open += 1;
    }
  }
  return summary;
}

export function exportEntriesAsJson(entries = []) {
  const sanitized = entries.map((entry) => ({
    id: sanitizePlainLine(entry.id, 64),
    shortLabel: sanitizeMedicineNote(entry.shortLabel, { max: 140, multiline: false }),
    stateId: sanitizePlainLine(entry.stateId, 20),
    facilityTier: sanitizePlainLine(entry.facilityTier, 40),
    categoryId: sanitizePlainLine(entry.categoryId, 50),
    statusId: sanitizePlainLine(entry.statusId, 40),
    observedDate: sanitizePlainLine(entry.observedDate, 10),
    nextReviewDate: sanitizePlainLine(entry.nextReviewDate || '', 10),
    notes: sanitizeMedicineNote(entry.notes || '', { max: 400, multiline: false }),
    provenance: entry.provenance === 'illustrative_sample' ? 'illustrative_sample' : 'user_entered',
    officiallyConfirmed: false,
  }));
  return JSON.stringify(
    {
      schemaVersion: 1,
      ruleVersion: RULE_VERSION,
      exportedAtNote: 'Local browser export only — not an official hospital or government record.',
      entries: sanitized,
    },
    null,
    2,
  );
}

export function exportEntriesAsCsv(entries = []) {
  const headers = [
    'id',
    'shortLabel',
    'stateId',
    'facilityTier',
    'categoryId',
    'statusId',
    'observedDate',
    'nextReviewDate',
    'provenance',
    'officiallyConfirmed',
    'notes',
  ];
  const rows = [headers.map(escapeCsvCell).join(',')];
  for (const entry of entries) {
    const values = [
      sanitizePlainLine(entry.id, 64),
      sanitizeMedicineNote(entry.shortLabel, { max: 140, multiline: false }),
      sanitizePlainLine(entry.stateId, 20),
      sanitizePlainLine(entry.facilityTier, 40),
      sanitizePlainLine(entry.categoryId, 50),
      sanitizePlainLine(entry.statusId, 40),
      sanitizePlainLine(entry.observedDate, 10),
      sanitizePlainLine(entry.nextReviewDate || '', 10),
      entry.provenance === 'illustrative_sample' ? 'illustrative_sample' : 'user_entered',
      'false',
      sanitizeMedicineNote(entry.notes || '', { max: 400, multiline: false }),
    ];
    rows.push(values.map(escapeCsvCell).join(','));
  }
  return rows.join('\n');
}

export function exportEntriesAsText(entries = []) {
  if (!entries.length) {
    return 'No local follow-up entries recorded. Civic Help Setu stores notes only in your browser.';
  }
  return entries
    .map(
      (entry, index) =>
        `${index + 1}. [${entry.observedDate}] ${sanitizeMedicineNote(entry.shortLabel, { max: 140, multiline: false })} (${entry.stateId} / ${entry.facilityTier}) — ${entry.statusId}${entry.provenance === 'illustrative_sample' ? ' [ILLUSTRATIVE SAMPLE]' : ''}\n   Notes: ${sanitizeMedicineNote(entry.notes || 'None', { max: 300, multiline: false })}`,
    )
    .join('\n\n');
}

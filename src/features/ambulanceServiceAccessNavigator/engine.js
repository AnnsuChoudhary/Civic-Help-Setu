/**
 * @file engine.js
 * @description Pure deterministic logic for source freshness evaluation,
 * multi-level (central/state/district/local-body) jurisdiction routing,
 * checklist progress, privacy-safe drafts, filterable source directory,
 * JSON/CSV exports, and correction-report markdown generation (#6933).
 */

import {
  DOCUMENT_CHECKLIST,
  ESCALATION_LADDER,
  GUIDE_META,
  ISSUE_TYPE_OPTIONS,
  LOCAL_CONTEXT_OPTIONS,
  OFFICIAL_SOURCES,
  SERVICE_TIER_OPTIONS,
  STATE_PROFILES,
} from './catalog.js';
import {
  escapeCsvCell,
  redactAmbulanceNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  AGING_THRESHOLD_DAYS,
  daysBetweenIsoDates,
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  STALE_THRESHOLD_DAYS,
} from './schema.js';

/**
 * Evaluates a source record's freshness and usability status transparently.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source || typeof source !== 'object') {
    return { status: 'unavailable', ageDays: null, label: 'Unavailable', clickableUrl: '' };
  }

  const effectiveRef = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const rawUrl = source.url || '';
  const validHttps = safeHttpsUrl(rawUrl);
  const shareableUrl = validHttps ? safeShareableHttpsUrl(validHttps) : '';

  if (source.status === 'unavailable' || (rawUrl && !validHttps)) {
    return {
      status: 'unavailable',
      ageDays: null,
      label: 'Unavailable / insecure link withheld',
      clickableUrl: '',
    };
  }

  if (source.status === 'conflicting') {
    return {
      status: 'conflicting',
      ageDays: daysBetweenIsoDates(source.lastVerifiedDate, effectiveRef),
      label: 'Conflicting data — confirm officially',
      clickableUrl: shareableUrl,
    };
  }

  if (source.status === 'superseded') {
    return {
      status: 'superseded',
      ageDays: daysBetweenIsoDates(source.lastVerifiedDate, effectiveRef),
      label: 'Superseded — check latest order',
      clickableUrl: shareableUrl,
    };
  }

  if (!source.lastVerifiedDate || !isValidIsoDate(source.lastVerifiedDate)) {
    return {
      status: 'unverified',
      ageDays: null,
      label: 'Unverified date',
      clickableUrl: shareableUrl,
    };
  }

  const ageDays = daysBetweenIsoDates(source.lastVerifiedDate, effectiveRef);
  if (ageDays < 0) {
    return {
      status: 'future_dated',
      ageDays,
      label: 'Future-dated verification — check clock/record',
      clickableUrl: shareableUrl,
    };
  }

  if (ageDays > STALE_THRESHOLD_DAYS) {
    return {
      status: 'stale',
      ageDays,
      label: `Stale (${ageDays} days since review)`,
      clickableUrl: shareableUrl,
    };
  }

  if (ageDays > AGING_THRESHOLD_DAYS) {
    return {
      status: 'aging',
      ageDays,
      label: `Aging (${ageDays} days since review)`,
      clickableUrl: shareableUrl,
    };
  }

  return {
    status: 'fresh',
    ageDays,
    label: `Verified ${ageDays} day${ageDays === 1 ? '' : 's'} ago`,
    clickableUrl: shareableUrl,
  };
}

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
}

/**
 * Resolves a jurisdiction-aware ambulance access, referral, and complaint route
 * across central, state, district, and local-body authorities.
 */
export function resolveAmbulanceRoute(input, referenceDate = DEFAULT_REFERENCE_DATE) {
  const state =
    STATE_PROFILES.find((item) => item.id === input?.stateId) ||
    STATE_PROFILES.find((item) => item.id === 'other_india');
  const serviceTier =
    SERVICE_TIER_OPTIONS.find((item) => item.id === input?.serviceTier) ||
    SERVICE_TIER_OPTIONS[0];
  const issueType =
    ISSUE_TYPE_OPTIONS.find((item) => item.id === input?.issueType) ||
    ISSUE_TYPE_OPTIONS[0];
  const localContext =
    LOCAL_CONTEXT_OPTIONS.find((item) => item.id === input?.localContext) ||
    LOCAL_CONTEXT_OPTIONS[1];

  const isEmergency = Boolean(input?.isEmergency);
  const hasWrittenSlip = Boolean(input?.hasWrittenSlip);

  const primarySourceIds = new Set([
    state.primarySourceId,
    ...(state.secondarySourceIds || []),
    'src-erss-112',
    'src-nhm-nas',
  ]);

  if (serviceTier.id === 'private_or_paid' || localContext.id === 'private_hospital') {
    primarySourceIds.add('src-ejagriti');
    primarySourceIds.add('src-clinical-establishments');
  }
  if (localContext.id === 'highway_or_transit') {
    primarySourceIds.add('src-morth-good-samaritan');
  }
  if (issueType.id === 'overcharging_or_cash_demand') {
    primarySourceIds.add('src-ejagriti');
    primarySourceIds.add('src-cpgrams');
  }
  if (issueType.id === 'no_dispatch_or_delay' || issueType.id === 'refusal_or_denial') {
    primarySourceIds.add('src-cpgrams');
  }

  const matchedSources = Array.from(primarySourceIds)
    .map(getSourceById)
    .filter(Boolean)
    .map((source) => ({
      ...source,
      freshness: evaluateSourceFreshness(source, referenceDate),
    }));

  const warnings = [];
  if (isEmergency) {
    warnings.push(
      `Immediate safety priority: call ${state.emergencyNumbers} now or go straight to the nearest emergency department. Do not wait on a complaint form or portal.`
    );
  }
  if (state.dataGapNote) {
    warnings.push(state.dataGapNote);
  }
  if (matchedSources.some((src) => src.freshness.status === 'stale')) {
    warnings.push(
      'One or more linked official sources are stale (>180 days since verification). Cross-check current helpline or grievance contacts directly with the district office.'
    );
  }
  if (
    serviceTier.id === 'inter_facility_referral' &&
    !hasWrittenSlip
  ) {
    warnings.push(
      'No written referral slip noted yet: politely request a signed referral note naming stabilization provided and the receiving facility before escalations.'
    );
  }
  if (
    serviceTier.id === 'private_or_paid' &&
    issueType.id === 'overcharging_or_cash_demand'
  ) {
    warnings.push(
      'Jurisdiction split: public 108/102 fleets are overseen by State NHM / District CMO, whereas private paid-ambulance billing disputes generally go to District RTO / Clinical Establishments Authority or e-Jagriti Consumer Commissions.'
    );
  }

  const levelBreakdown = [
    {
      level: 'local_body',
      label: 'Local Body / Facility / Block Level',
      authority: localContext.authorityNote,
      detail: state.localBodyNote,
    },
    {
      level: 'district',
      label: 'District Level',
      authority: state.districtAuthority,
      detail:
        'Handles district referral audits, CHC/DH accountability, JSSK complaints, and (where applicable) District Registering Authority oversight of private establishments.',
    },
    {
      level: 'state',
      label: 'State / UT Level',
      authority: state.stateOperatorLabel,
      detail: `${state.clinicalLawNote} Active numbers to verify: ${state.emergencyNumbers}; maternal/infant: ${state.maternalNumber}.`,
    },
    {
      level: 'central',
      label: 'Central / National Level',
      authority: 'MoHFW (NHM / NAS), MHA (ERSS 112), DARPG (CPGRAMS), Consumer Affairs (e-Jagriti)',
      detail:
        'Sets operational frameworks (108/102/112/JSSK) and hosts escalation portals; day-to-day dispatch and fleet tenders are operated by States/UTs.',
    },
  ];

  const primaryActionPath =
    serviceTier.id === 'private_or_paid'
      ? 'Document bill/receipt → District RTO / Registering Authority → e-Jagriti Consumer Commission (if deficiency of service or overcharging).'
      : serviceTier.id === 'inter_facility_referral'
        ? 'Facility Duty MO / RMO (signed referral slip) → District CMO / Referral Desk → State NHM SPMU → CPGRAMS.'
        : 'Call-centre supervisor / Local Health Desk → District CMO / Civil Surgeon → State NHM / Health Dept Portal → CPGRAMS.';

  return {
    state,
    serviceTier,
    issueType,
    localContext,
    isEmergency,
    hasWrittenSlip,
    primaryActionPath,
    levelBreakdown,
    matchedSources,
    warnings,
    ruleVersion: GUIDE_META.ruleVersion,
    referenceDate: isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE,
    scopeDisclaimer: GUIDE_META.scopeDisclaimer,
  };
}

/**
 * Computes checklist completion counts and percentage.
 */
export function computeChecklistProgress(checkedIds = []) {
  const validSet = new Set(DOCUMENT_CHECKLIST.map((item) => item.id));
  const uniqueChecked = Array.from(
    new Set((Array.isArray(checkedIds) ? checkedIds : []).filter((id) => validSet.has(id)))
  );
  const total = DOCUMENT_CHECKLIST.length;
  const completed = uniqueChecked.length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    remainingIds: DOCUMENT_CHECKLIST.filter((item) => !uniqueChecked.includes(item.id)).map(
      (item) => item.id
    ),
  };
}

/**
 * Builds a privacy-scrubbed offline grievance preparation draft.
 * Does NOT submit anywhere.
 */
export function buildSanitizedComplaintDraft({ route, note = '', eventDate = '' }) {
  const safeDate = isValidIsoDate(eventDate) ? eventDate : '[INSERT_DATE]';
  const safeNote = redactAmbulanceNote(note || '', { max: 800, multiline: true });
  const lines = [
    'Subject: Factual Request for Review — Ambulance / Referral Transport Issue',
    '',
    `Draft prepared offline via Civic Help Setu (NOT submitted automatically; Rule v${route.ruleVersion})`,
    '',
    `State / UT: ${route.state.name}`,
    `Service Type: ${route.serviceTier.label}`,
    `Issue Category: ${route.issueType.label}`,
    `Pickup / Facility Context: ${route.localContext.label}`,
    `Incident Date: ${safeDate}`,
    `Written Referral Slip Available: ${route.hasWrittenSlip ? 'Yes' : 'No / Not noted'}`,
    '',
    'Suggested Official Authority Path:',
    `- Local / Facility: ${route.levelBreakdown[0].authority}`,
    `- District: ${route.levelBreakdown[1].authority}`,
    `- State / UT: ${route.levelBreakdown[2].authority}`,
    '',
    'Factual Summary (sensitive identifiers scrubbed):',
    safeNote || '[Add a brief factual summary here. Keep Aadhaar, phone numbers, diagnoses, and vehicle IDs out of shared drafts.]',
    '',
    'Requested Clarification / Action:',
    '- Confirm the applicable service standard, active dispatch/referral log review, and written response timeline.',
    '- Provide the official grievance ticket number and next escalation authority if unresolved.',
    '',
    'Reminder: Attach original receipts or referral slips only inside the verified official government portal or in-person desk.',
  ];
  return lines.join('\n');
}

/**
 * Filters the source directory by level, freshness status, and keyword query.
 */
export function filterSources({
  query = '',
  level = 'all',
  freshnessFilter = 'all',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const needle = String(query || '').trim().toLowerCase();
  return OFFICIAL_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source, referenceDate),
  })).filter((item) => {
    if (level !== 'all' && item.level !== level) return false;
    if (freshnessFilter !== 'all' && item.freshness.status !== freshnessFilter) return false;
    if (!needle) return true;
    const haystack = [
      item.title,
      item.authority,
      item.geography,
      item.summary,
      item.dataKind,
      item.freshness.status,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}

/**
 * Returns escalation ladder with hydrated source metadata and freshness status.
 */
export function getHydratedEscalationLadder(referenceDate = DEFAULT_REFERENCE_DATE) {
  return ESCALATION_LADDER.map((step) => ({
    ...step,
    sources: step.sourceIds
      .map(getSourceById)
      .filter(Boolean)
      .map((src) => ({
        ...src,
        freshness: evaluateSourceFreshness(src, referenceDate),
      })),
  }));
}

/**
 * Serializes local follow-up entries into formula-safe CSV text.
 */
export function exportFollowUpsToCsv(entries = []) {
  const headers = [
    'ID',
    'Short Label',
    'State ID',
    'District Hint',
    'Service Tier',
    'Issue Type',
    'Context',
    'Stage',
    'Event Date',
    'Next Review Date',
    'Written Slip',
    'Safe Notes',
    'Data Kind',
  ];
  const rows = (Array.isArray(entries) ? entries : []).map((entry) =>
    [
      entry.id,
      entry.shortLabel,
      entry.stateId,
      entry.districtHint,
      entry.serviceTier,
      entry.issueType,
      entry.localContext,
      entry.stage,
      entry.eventDate,
      entry.nextReviewDate,
      entry.writtenSlipReceived ? 'Yes' : 'No',
      entry.safeNotes,
      entry.dataKind || 'local_draft_unverified',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

/**
 * Serializes local follow-up entries to clean JSON with metadata wrapper.
 */
export function exportFollowUpsToJson(entries = []) {
  return JSON.stringify(
    {
      exportedFrom: 'Civic Help Setu — Ambulance Service Access Navigator',
      issueRef: GUIDE_META.issueRef,
      ruleVersion: GUIDE_META.ruleVersion,
      dataKind: 'local_draft_unverified',
      notice: GUIDE_META.scopeDisclaimer,
      entries: Array.isArray(entries) ? entries : [],
    },
    null,
    2
  );
}

/**
 * Builds a privacy-sanitized Markdown issue report for source corrections.
 */
export function buildCorrectionReportMarkdown(report = {}) {
  const safeSummary = redactAmbulanceNote(report.summary || '', { max: 800, multiline: true });
  const safeGeography = redactAmbulanceNote(report.geography || '', { max: 120, multiline: false });
  const safeSourceId = redactAmbulanceNote(report.sourceId || '', { max: 80, multiline: false });
  const safeUrl = report.suggestedUrl ? safeShareableHttpsUrl(report.suggestedUrl) : '';
  const safeDate = isValidIsoDate(report.observedDate) ? report.observedDate : 'Not provided';

  return [
    `### Source Correction Draft (${GUIDE_META.issueRef})`,
    '',
    `- **Category:** ${report.category || 'stale_source'}`,
    `- **Affected Source ID:** ${safeSourceId || 'Not specified'}`,
    `- **Geography / State / District:** ${safeGeography || 'Not specified'}`,
    `- **Observed Date:** ${safeDate}`,
    `- **Suggested Official HTTPS URL:** ${safeUrl || 'None provided'}`,
    `- **Rule Version Seen:** ${GUIDE_META.ruleVersion}`,
    '',
    '#### Summary (Personal Data Redacted)',
    safeSummary || '(No summary provided)',
    '',
    '_Generated locally in browser. Review before posting publicly — do not include Aadhaar, phone numbers, diagnoses, or ambulance trip/vehicle IDs._',
  ].join('\n');
}

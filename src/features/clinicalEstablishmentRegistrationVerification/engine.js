/**
 * @file engine.js
 * @description Pure deterministic workflow engine for freshness evaluation,
 * multi-tier authority routing, evidence checklist progress, privacy-safe
 * draft & correction report generation, source filtering, and JSON/CSV/text
 * exports for Clinical Establishment Registration Verification (#6931).
 */

import {
  CHECKLIST_ITEMS,
  DISTINCTION_CARDS,
  ESCALATION_TIERS,
  FACILITY_TYPE_OPTIONS,
  getSourceById,
  getStateProfileById,
  GUIDE_META,
  ISSUE_CATEGORY_OPTIONS,
  LOCAL_BODY_OPTIONS,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  detectScopeBoundaryRequest,
  detectSensitivePatterns,
  escapeCsvCell,
  safeDisplayUrl,
  sanitizeClinicalNote,
  sanitizePlainLine,
} from './privacy.js';
import {
  AGING_THRESHOLD_DAYS,
  DEFAULT_REFERENCE_DATE,
  diffIsoDays,
  isValidIsoDate,
  RULE_VERSION,
  STALE_THRESHOLD_DAYS,
  validateCorrectionReport,
  validateDecisionInput,
} from './schema.js';

const FRESHNESS_DISPLAY = Object.freeze({
  fresh: { label: 'Fresh (<= 90 days)', symbol: '[OK]' },
  aging: { label: 'Aging (91-180 days)', symbol: '[!]' },
  stale: { label: 'Stale (> 180 days)', symbol: '[OLD]' },
  future_dated: { label: 'Future-dated (verify)', symbol: '[?]' },
  unverified: { label: 'Unverified', symbol: '[UNVERIFIED]' },
  conflicting: { label: 'Conflicting guidance', symbol: '[CONFLICT]' },
  unavailable: { label: 'Unavailable / unsafe link', symbol: '[OFFLINE/BLOCKED]' },
  superseded: { label: 'Superseded circular', symbol: '[REPLACED]' },
});

/**
 * Evaluates a source record's freshness and safe display URL relative to
 * `referenceDate`, surfacing incomplete, conflicting, unavailable, or outdated
 * records transparently.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const safeUrl = safeDisplayUrl(source?.url || '');
  const refDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const ageDays = source?.lastVerifiedDate
    ? diffIsoDays(source.lastVerifiedDate, refDate)
    : null;

  let status = 'fresh';
  let reason;

  if (!source || typeof source !== 'object') {
    status = 'unavailable';
    reason = 'Source metadata is missing.';
  } else if (source.registryStatus === 'unavailable' || (source.url && !safeUrl)) {
    status = 'unavailable';
    reason = 'Source URL is unavailable or rejected because it is not HTTPS.';
  } else if (source.registryStatus === 'superseded') {
    status = 'superseded';
    reason = 'Notice has been superseded by newer rules; do not rely on it.';
  } else if (source.registryStatus === 'conflicting') {
    status = 'conflicting';
    reason = 'Official notices or scope exemptions differ across regimes; verify directly with the authority.';
  } else if (source.registryStatus === 'unverified' || !source.lastVerifiedDate || ageDays === null) {
    status = 'unverified';
    reason = 'No verified review date is recorded for this item.';
  } else if (ageDays < 0) {
    status = 'future_dated';
    reason = 'Verification date is ahead of the current reference date; treat as requiring review.';
  } else if (ageDays > STALE_THRESHOLD_DAYS) {
    status = 'stale';
    reason = `Last verified ${ageDays} days ago (> ${STALE_THRESHOLD_DAYS} days). Confirm directly on the official portal.`;
  } else if (ageDays > AGING_THRESHOLD_DAYS) {
    status = 'aging';
    reason = `Last verified ${ageDays} days ago (91–${STALE_THRESHOLD_DAYS} days). Re-verification queued.`;
  } else {
    reason = `Last verified ${ageDays} day${ageDays === 1 ? '' : 's'} ago.`;
  }

  const display = FRESHNESS_DISPLAY[status] || FRESHNESS_DISPLAY.unverified;
  return {
    status,
    label: display.label,
    symbol: display.symbol,
    ageDays,
    reason,
    safeUrl,
    linkAllowed: Boolean(safeUrl) && status !== 'unavailable',
  };
}

export function enrichSource(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  return {
    ...source,
    freshness: evaluateSourceFreshness(source, referenceDate),
  };
}

function selectEscalationChain(input, stateProfile) {
  const wanted = new Set(['tier-1-facility']);
  if (input.isPublicFacility || input.facilityType === 'central_govt_cantt') {
    wanted.add('tier-4-public');
    wanted.add('tier-2-district');
  } else {
    wanted.add('tier-2-district');
    wanted.add('tier-3-state');
  }
  if (
    input.localBodyType === 'municipal_corporation' ||
    input.localBodyType === 'municipality_nagar_panchayat' ||
    input.localBodyType === 'cantonment_board' ||
    stateProfile.id === 'MH'
  ) {
    wanted.add('tier-2-local');
  }
  if (input.issueCategory === 'qualification_scope_concern') {
    wanted.add('tier-4-practitioner');
  }
  if (
    input.issueCategory === 'billing_receipt_dispute' ||
    input.issueCategory === 'missing_rate_display'
  ) {
    wanted.add('tier-4-consumer');
  }
  if (input.issueCategory === 'record_evidence_prep') {
    wanted.add('tier-4-public');
  }

  return ESCALATION_TIERS.filter((tier) => wanted.has(tier.id));
}

function buildLocalBodyAuthorityText(localBodyType, stateProfile) {
  if (localBodyType === 'cantonment_board') {
    return 'Cantonment Board Health Dept. (trade/premises licence separate from CEA 2010; Armed Forces hospitals exempt).';
  }
  if (localBodyType === 'gram_panchayat_rural') {
    return `Gram Panchayat / Block office (rural premises/sanitation only). Clinical registration rests with the District Authority (${stateProfile.districtAuthority}).`;
  }
  if (stateProfile.id === 'MH' && localBodyType === 'municipal_corporation') {
    return 'Municipal Corporation Medical Officer of Health (directly administers BNHRA 1949 Form C nursing-home registration in corporation limits).';
  }
  return 'Municipal Corporation / Municipality Health Officer (trade licence & sanitation NOC only — NOT a clinical establishment registration certificate).';
}

/**
 * Resolves the complete jurisdiction-aware workflow output from validated user inputs.
 */
export function resolveVerificationWorkflow(input, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validStateIds = STATE_PROFILES.map((s) => s.id);
  const validation = validateDecisionInput(input, validStateIds);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors };
  }

  const stateProfile = getStateProfileById(input.stateId);
  const facilityMeta = FACILITY_TYPE_OPTIONS.find((f) => f.id === input.facilityType);
  const issueMeta = ISSUE_CATEGORY_OPTIONS.find((c) => c.id === input.issueCategory);
  const localBodyMeta = LOCAL_BODY_OPTIONS.find((l) => l.id === input.localBodyType);

  const sourceIdSet = new Set(stateProfile.sourceIds);
  sourceIdSet.add('src-cea-central');
  if (input.issueCategory === 'qualification_scope_concern') sourceIdSet.add('src-nmc-ethics');
  if (input.issueCategory === 'billing_receipt_dispute') {
    sourceIdSet.add('src-nch');
    sourceIdSet.add('src-ejagriti');
  }
  if (
    input.isPublicFacility ||
    input.facilityType === 'central_govt_cantt' ||
    input.issueCategory === 'record_evidence_prep'
  ) {
    sourceIdSet.add('src-cpgrams');
    sourceIdSet.add('src-rti-online');
  }

  const relevantSources = Array.from(sourceIdSet)
    .map(getSourceById)
    .filter(Boolean)
    .map((src) => enrichSource(src, referenceDate));

  const warnings = [];
  if (input.isUrgentClinicalRisk) {
    warnings.push({
      level: 'urgent',
      title: 'Immediate Emergency Priority',
      message: `If there is an active medical emergency, call ${GUIDE_META.emergencyNumber} (or ${GUIDE_META.ambulanceNumber} ambulance) or go directly to the nearest emergency department before checking registration paperwork.`,
    });
  }
  if (input.facilityType === 'central_govt_cantt') {
    warnings.push({
      level: 'info',
      title: 'Central / Armed Forces Exemption Notice',
      message:
        'Establishments owned, controlled, or managed by the Armed Forces are exempt from CEA 2010. Use departmental grievance channels or CPGRAMS for administrative concerns.',
    });
  }
  if (stateProfile.id === 'DL' && input.facilityType === 'outpatient_clinic') {
    warnings.push({
      level: 'conflict',
      title: 'Conflicting Scope Coverage for Outpatient Clinics',
      message:
        'Delhi enforces the 1953 Nursing Homes Registration Act rather than Central CEA 2010. Single-doctor/OPD clinics may differ from bedded nursing homes in registration requirements — confirm directly with GNCTD DGHS.',
    });
  }
  if (stateProfile.gapNote) {
    warnings.push({
      level: stateProfile.coverageStatus === 'incomplete' ? 'gap' : 'warning',
      title:
        stateProfile.coverageStatus === 'incomplete'
          ? 'Jurisdiction Gap Notice (Fallback Profile)'
          : `Data Freshness / Conflict Notice (${stateProfile.name})`,
      message: stateProfile.gapNote,
    });
  }
  if (!input.hasDisplayedCert && input.issueCategory === 'verify_registration') {
    warnings.push({
      level: 'info',
      title: 'Missing Display ≠ Proof of Non-Registration',
      message:
        'An absent reception certificate warrants polite verification and, if unresolved, a DRA/CMO query — it is not by itself a legal finding that the facility is unregistered.',
    });
  }

  const governanceTiers = [
    {
      tier: 'central',
      authority:
        input.facilityType === 'central_govt_cantt'
          ? 'MoHFW / Concerned Central Ministry & CPGRAMS'
          : 'National Council for Clinical Establishments (MoHFW) & NMC / NCH / e-Jagriti',
      role:
        'Sets CEA 2010 framework (for adopted States/UTs), Rule 9 display norms, practitioner ethics (NMC), consumer billing remedies (CPA 2019), and central public-authority grievances.',
    },
    {
      tier: 'state',
      authority: stateProfile.stateAuthority,
      role: `Applicable framework: ${stateProfile.actName}. Regime type: ${
        stateProfile.regime === 'cea_2010_adopted'
          ? 'Central CEA 2010 (Adopted)'
          : stateProfile.regime === 'state_act'
            ? 'Independent State Act'
            : 'Unverified — confirm CEA 2010 vs State Act'
      }.`,
    },
    {
      tier: 'district',
      authority: stateProfile.districtAuthority,
      role: 'Handles provisional/permanent registration registers, renewals, inspections, and official show-cause or compliance inquiries.',
    },
    {
      tier: 'local',
      authority: localBodyMeta?.label || 'Local Body Health Dept.',
      role: buildLocalBodyAuthorityText(input.localBodyType, stateProfile),
    },
  ];

  const checklist = CHECKLIST_ITEMS.filter((item) =>
    item.requiredFor.includes(input.issueCategory),
  );

  const escalationChain = selectEscalationChain(input, stateProfile).map((tier) => ({
    ...tier,
    sources: tier.sourceIds
      .map(getSourceById)
      .filter(Boolean)
      .map((src) => enrichSource(src, referenceDate)),
  }));

  const primaryAuthority = input.isPublicFacility
    ? `Facility Medical Superintendent / ${stateProfile.stateAuthority} (plus CPGRAMS / RTI Online)`
    : stateProfile.id === 'MH' && input.localBodyType === 'municipal_corporation'
      ? 'Municipal Corporation Medical Officer of Health (BNHRA Form C) & Public Health Dept.'
      : stateProfile.districtAuthority;

  return {
    valid: true,
    errors: [],
    ruleVersion: RULE_VERSION,
    referenceDate,
    stateProfile,
    facilityMeta,
    issueMeta,
    localBodyMeta,
    primaryAuthority,
    governanceTiers,
    distinctions: DISTINCTION_CARDS,
    checklist,
    escalationChain,
    relevantSources,
    warnings,
  };
}

/**
 * Computes checklist completion counts for the currently applicable checklist.
 */
export function computeChecklistProgress(checklistItems = [], checkedDocIds = []) {
  const checkedSet = new Set(Array.isArray(checkedDocIds) ? checkedDocIds : []);
  const total = checklistItems.length;
  const completed = checklistItems.filter((item) => checkedSet.has(item.id)).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

/**
 * Filters the official and illustrative source directory by search text,
 * freshness status, and dataKind.
 */
export function filterSourcesDirectory(
  { search = '', freshnessStatus = 'all', dataKind = 'all' } = {},
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const q = sanitizePlainLine(search, 80).toLowerCase();
  return OFFICIAL_SOURCES.map((src) => enrichSource(src, referenceDate)).filter((src) => {
    if (freshnessStatus !== 'all' && src.freshness.status !== freshnessStatus) return false;
    if (dataKind !== 'all' && src.dataKind !== dataKind) return false;
    if (!q) return true;
    const haystack = [src.title, src.authority, src.geography, src.summary, src.ruleVersion]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Builds a privacy-sanitized plain-text verification/complaint evidence draft.
 * Automatically redacts sensitive patterns and flags scope-boundary queries
 * without echoing raw sensitive values back.
 */
export function buildSanitizedDraft({
  routeInput,
  routeResult,
  checkedDocIds = [],
  summaryText = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const sensitiveFindings = detectSensitivePatterns(summaryText);
  const scopeGuard = detectScopeBoundaryRequest(summaryText);
  const cleanSummary = sanitizeClinicalNote(summaryText, { max: 1200, multiline: true });

  const checkedTitles = (routeResult?.checklist || [])
    .filter((item) => checkedDocIds.includes(item.id))
    .map((item) => `- [x] ${item.title}`);

  const lines = [
    '=== PRIVACY-SANITIZED VERIFICATION / COMPLAINT EVIDENCE DRAFT ===',
    'Notice: Prepared locally using Civic Help Setu (informational aid only).',
    'NOT officially filed, NOT verified by a government authority, and NOT a legal determination.',
    `Rule Version: ${RULE_VERSION} | Reference Date: ${referenceDate}`,
    '',
    `State / UT: ${routeResult?.stateProfile?.name || routeInput?.stateId || 'Not specified'}`,
    `Applicable Regime: ${routeResult?.stateProfile?.actName || 'Verify locally'}`,
    `Establishment Type: ${routeResult?.facilityMeta?.label || routeInput?.facilityType || 'Not specified'}`,
    `Local Body Area: ${routeResult?.localBodyMeta?.label || routeInput?.localBodyType || 'Not specified'}`,
    `Topic: ${routeResult?.issueMeta?.label || routeInput?.issueCategory || 'Not specified'}`,
    `Observed Date: ${routeInput?.observedDate || referenceDate}`,
    `Intended External Authority: ${routeResult?.primaryAuthority || 'District Registering Authority (verify locally)'}`,
    `Registration Certificate Displayed?: ${routeInput?.hasDisplayedCert ? 'Yes (verify validity date)' : 'No / Not observed'}`,
    `Written Bills / Receipts Held?: ${routeInput?.hasWrittenBillsOrReceipts ? 'Yes (keep originals safe)' : 'No / Pending'}`,
    '',
    'Resident-Held Factual Summary (auto-redacted):',
    cleanSummary || '[Add brief non-identifying facts before external filing]',
    '',
    'Checklist Items Prepared:',
    ...(checkedTitles.length > 0 ? checkedTitles : ['- [ ] No checklist items ticked yet']),
    '',
    'Official Sources to Verify Directly:',
    ...(routeResult?.relevantSources || [])
      .filter((s) => s.freshness.linkAllowed)
      .slice(0, 4)
      .map((s) => `- ${s.title}: ${s.freshness.safeUrl} (Last verified: ${s.lastVerifiedDate})`),
    '',
    'Reminder: Attach only redacted copies when sharing; keep original bills and official orders safe.',
  ];

  return {
    text: lines.join('\n'),
    redactedCount: sensitiveFindings.length,
    sensitiveFindings,
    scopeGuard,
  };
}

/**
 * Generates a privacy-sanitized Markdown issue draft for reporting broken links,
 * outdated rules, missing state profiles, or conflicting notices.
 */
export function buildCorrectionReportDraft(reportInput) {
  const validation = validateCorrectionReport(reportInput);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors, markdown: '', sensitiveFindings: [] };
  }
  const sensitiveFindings = detectSensitivePatterns(reportInput.summary || '');
  const cleanSummary = sanitizeClinicalNote(reportInput.summary || '', {
    max: 500,
    multiline: true,
  });
  const cleanSourceId = sanitizePlainLine(reportInput.sourceId || 'unspecified', 64);
  const cleanUrl = reportInput.suggestedUrl ? safeDisplayUrl(reportInput.suggestedUrl) : '';

  const markdown = [
    '### Source / Data Correction Report (Issue #6931)',
    `- **Issue Type:** ${reportInput.issueType}`,
    `- **Affected Source / State:** ${cleanSourceId || 'unspecified'}`,
    `- **Rule Version:** ${RULE_VERSION}`,
    cleanUrl ? `- **Suggested Official HTTPS URL:** ${cleanUrl}` : '- **Suggested Official HTTPS URL:** (none provided)',
    '',
    '**Sanitized Summary:**',
    cleanSummary,
    '',
    '_Submitted as a privacy-minimized community correction draft. Contains no patient records, personal IDs, or credentials._',
  ].join('\n');

  return {
    valid: true,
    errors: {},
    markdown,
    sensitiveFindings,
  };
}

/**
 * Exports sanitized local evidence log entries as formula-injection-safe CSV.
 */
export function exportEntriesToCsv(entries = []) {
  const headers = [
    'id',
    'shortLabel',
    'stateId',
    'facilityType',
    'issueCategory',
    'localBodyType',
    'statusId',
    'observedDate',
    'nextReviewDate',
    'provenance',
    'officiallyConfirmed',
    'notes',
  ];
  const rows = [headers.map(escapeCsvCell).join(',')];
  for (const entry of entries) {
    rows.push(
      headers
        .map((key) => {
          if (key === 'notes' || key === 'shortLabel') {
            return escapeCsvCell(sanitizeClinicalNote(entry[key] || '', { max: 500, multiline: false }));
          }
          if (key === 'officiallyConfirmed') {
            return escapeCsvCell('false');
          }
          return escapeCsvCell(entry[key] ?? '');
        })
        .join(','),
    );
  }
  return rows.join('\n');
}

/**
 * Exports sanitized local evidence log entries as structured JSON.
 */
export function exportEntriesToJson(entries = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  return JSON.stringify(
    {
      schema: 'civic-help-setu.clinical-establishment-evidence-log',
      ruleVersion: RULE_VERSION,
      exportedAt: referenceDate,
      notice:
        'Local-only sanitized evidence log. Not officially filed and contains no server-verified status.',
      entries: entries.map((entry) => ({
        ...entry,
        shortLabel: sanitizeClinicalNote(entry.shortLabel || '', { max: 140, multiline: false }),
        notes: sanitizeClinicalNote(entry.notes || '', { max: 500, multiline: true }),
        officiallyConfirmed: false,
      })),
    },
    null,
    2,
  );
}

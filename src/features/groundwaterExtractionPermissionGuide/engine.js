/**
 * @file engine.js
 * @description Pure domain logic for the Groundwater Extraction Permission and
 * Borewell Compliance Guide (#7282):
 * - Source freshness evaluation (`verified`, `aging`, `stale`, `expired`,
 *   `conflicting`, `missing`, `unavailable`)
 * - State-sensitive jurisdiction routing & cautious exemption explanation
 * - Renewal window checker (CGWA Clause 11.0(i) scoped strictly to CGWA areas)
 * - Obligation / rule / evidence filtering
 * - Redacted local entry creation, complaint draft preview & gap-report builder
 * - Safe JSON / CSV (CWE-1236) / TXT exports
 */

import {
  COMPLIANCE_OBLIGATIONS,
  COMPLAINT_ISSUES,
  EVIDENCE_CHECKLIST_ITEMS,
  getSourceById,
  getStateProfileById,
  GUIDE_META,
  OFFICIAL_SOURCES,
  RULE_FEE_DEADLINES,
  USAGE_CATEGORIES,
} from './catalog.js';
import {
  isOfficialGroundwaterUrl,
  neutralizeCsvCell,
  redactGroundwaterNote,
  safeOfficialUrl,
  sanitizeEntryForStorage,
} from './privacy.js';
import {
  daysBetweenIsoDates,
  DEFAULT_REFERENCE_DATE,
  FRESHNESS_THRESHOLDS,
  isValidIsoDate,
} from './schema.js';

/**
 * Evaluates a single official source record relative to `referenceDate` without
 * hiding missing URLs, conflicts, expired validity dates, or unavailable feeds.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const ref = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  if (!source || typeof source !== 'object') {
    return {
      status: 'missing',
      ageDays: null,
      safeUrl: '',
      reason: 'Source record is missing.',
      isExpiredByDate: false,
      isFutureDate: false,
    };
  }

  if (source.catalogStatus === 'unavailable') {
    return {
      status: 'unavailable',
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? daysBetweenIsoDates(source.lastVerifiedDate, ref)
        : null,
      safeUrl: '',
      reason: source.caveats || 'Live data feed or external portal integration is unavailable.',
      isExpiredByDate: false,
      isFutureDate: false,
    };
  }

  const safeUrl = source.url ? safeOfficialUrl(source.url) : '';
  const hasValidOfficialUrl = Boolean(source.url && isOfficialGroundwaterUrl(source.url) && safeUrl);

  if (source.catalogStatus === 'missing' || !hasValidOfficialUrl) {
    return {
      status: 'missing',
      ageDays: null,
      safeUrl: '',
      reason: source.url
        ? 'URL blocked or unallowlisted — verify official HTTPS `.gov.in`/`.nic.in` portal manually.'
        : 'No verified official HTTPS portal URL is stored for this record yet.',
      isExpiredByDate: false,
      isFutureDate: false,
    };
  }

  if (source.validTo && isValidIsoDate(source.validTo)) {
    const pastValidTo = daysBetweenIsoDates(source.validTo, ref);
    if (pastValidTo !== null && pastValidTo > 0) {
      return {
        status: 'expired',
        ageDays: isValidIsoDate(source.lastVerifiedDate)
          ? daysBetweenIsoDates(source.lastVerifiedDate, ref)
          : null,
        safeUrl,
        reason: `Validity ended on ${source.validTo} (superseded). Do not rely on this rule for current filings.`,
        isExpiredByDate: true,
        isFutureDate: false,
      };
    }
  }

  if (source.catalogStatus === 'expired') {
    return {
      status: 'expired',
      ageDays: null,
      safeUrl,
      reason: 'Record is marked expired or superseded.',
      isExpiredByDate: true,
      isFutureDate: false,
    };
  }

  if (source.catalogStatus === 'conflicting') {
    return {
      status: 'conflicting',
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? daysBetweenIsoDates(source.lastVerifiedDate, ref)
        : null,
      safeUrl,
      reason:
        source.conflictNote ||
        'Conflicting or amending notices apply — review both base and amended texts before relying on an exemption.',
      isExpiredByDate: false,
      isFutureDate: false,
    };
  }

  if (!isValidIsoDate(source.lastVerifiedDate)) {
    return {
      status: 'missing',
      ageDays: null,
      safeUrl,
      reason: 'Last-verified date is missing or invalid; re-verify on the official portal.',
      isExpiredByDate: false,
      isFutureDate: false,
    };
  }

  const ageDays = daysBetweenIsoDates(source.lastVerifiedDate, ref);
  if (ageDays < 0) {
    return {
      status: 'conflicting',
      ageDays,
      safeUrl,
      reason: `Last-verified date (${source.lastVerifiedDate}) is after the reference date (${ref}). Check date assumptions.`,
      isExpiredByDate: false,
      isFutureDate: true,
    };
  }

  if (ageDays > FRESHNESS_THRESHOLDS.STALE_MAX_DAYS) {
    return {
      status: 'expired',
      ageDays,
      safeUrl,
      reason: `Last verified ${ageDays} days ago (>365 days). Treat as expired until re-checked on the official portal.`,
      isExpiredByDate: true,
      isFutureDate: false,
    };
  }

  if (ageDays > FRESHNESS_THRESHOLDS.AGING_MAX_DAYS) {
    return {
      status: 'stale',
      ageDays,
      safeUrl,
      reason: `Last verified ${ageDays} days ago (>180 days). Re-verify before acting.`,
      isExpiredByDate: false,
      isFutureDate: false,
    };
  }

  if (ageDays > FRESHNESS_THRESHOLDS.VERIFIED_MAX_DAYS) {
    return {
      status: 'aging',
      ageDays,
      safeUrl,
      reason: `Last verified ${ageDays} days ago (91–180 days). Schedule a periodic check.`,
      isExpiredByDate: false,
      isFutureDate: false,
    };
  }

  return {
    status: 'verified',
    ageDays,
    safeUrl,
    reason: `Last verified ${ageDays} day${ageDays === 1 ? '' : 's'} ago against official reference.`,
    isExpiredByDate: false,
    isFutureDate: false,
  };
}

/**
 * Resolves the state-sensitive groundwater guidance pathway, cautious exemption
 * caveats, explicit assumptions, conflicts, and linked sources.
 */
export function resolveGroundwaterGuidance({
  stateId = 'CENTRAL_CGWA',
  stressZone = 'unknown',
  usageCategory = 'domestic_individual',
  borewellStatus = 'unknown_status',
  hasSafetyHazard = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const profile = getStateProfileById(stateId);
  const sources = profile.portalSourceIds
    .map((id) => getSourceById(id))
    .filter(Boolean)
    .map((src) => ({ ...src, freshness: evaluateSourceFreshness(src, referenceDate) }));

  const isUnknownState = profile.frameworkType === 'unknown';
  const isStateIndependent = profile.frameworkType === 'state_authority';
  const isDualOverlap = profile.frameworkType === 'dual_overlap';
  const isNotifiedOrStressed =
    stressZone === 'over_exploited' || stressZone === 'critical' || stressZone === 'notified_area';

  let outcomeId;
  let headline;
  let plainExplanation;
  const exemptionCaveats = [];

  if (isUnknownState) {
    outcomeId = 'unknown_needs_official_check';
    headline = 'State jurisdiction unverified — check CGWA vs State Act first';
    plainExplanation =
      'No verified State-specific rule profile is loaded for this selection. Do not assume central CGWA guidelines or exemptions apply until you confirm whether your State runs its own Groundwater Authority.';
    exemptionCaveats.push(
      'Never rely on another State’s exemption rules, fees, or deadlines.',
      'Confirm whether your block/taluk is classified as Notified or Over-Exploited on CGWB / State portals.',
    );
  } else if (usageCategory === 'domestic_individual') {
    if (isNotifiedOrStressed || profile.id === 'DL' || profile.id === 'KA' || profile.id === 'GA') {
      outcomeId = 'conditional_verify_exemption';
      headline = 'Conditional — do NOT assume domestic borewells are exempt here';
      plainExplanation =
        'While individual households are generally exempt from CGWA NOCs in many central areas, notified zones, urban authorities (such as NCT of Delhi, parts of Karnataka/Goa), and municipal orders frequently require prior registration or permission even for domestic wells.';
    } else {
      outcomeId = 'cautious_general_exemption';
      headline = 'Cautiously likely exempt from CGWA NOC — still verify local/State rules';
      plainExplanation =
        'Under central baselines, standalone single-household drinking/domestic use is broadly exempt from formal NOC requirements. However, local State Acts, municipal building bye-laws, rainwater harvesting mandates, and notified-area orders still override general assumptions.';
    }
    exemptionCaveats.push(
      'Exemption applies strictly to non-commercial drinking/domestic use by an individual household.',
      'Selling water, supplying commercial tenants/tankers, or constructing in a notified/restricted zone can void the exemption.',
      'Municipal rainwater harvesting (RWH) bye-laws and local drilling-rig rules may still apply.',
    );
  } else if (usageCategory === 'residential_society') {
    outcomeId = 'conditional_verify_exemption';
    headline = 'Verify apartment / group housing society rules & RWH obligations';
    plainExplanation =
      'Amendment S.O. 1509(E) updated central rules for Residential Apartments and Group Housing Societies drawing groundwater strictly for domestic/drinking use. Applicability depends heavily on local State Acts, municipal water availability, and notified-area limits.';
    exemptionCaveats.push(
      'Read base S.O. 3289(E) together with Amendment S.O. 1509(E) in CGWA-regulated States.',
      'Stricter State or urban utility rules (e.g., DJB, KGWA, UPGWD, HWRA, CMWSSB) override central reliefs.',
      'Mandatory rainwater harvesting, sewage treatment/reuse, or water metering conditions may still apply.',
    );
  } else if (usageCategory === 'agriculture') {
    if (stressZone === 'notified_area' || profile.id === 'DL') {
      outcomeId = 'conditional_verify_exemption';
      headline = 'Verify notified-area restrictions even for agricultural wells';
      plainExplanation =
        'Agricultural irrigation is widely exempt from CGWA NOCs nationwide, but notified zones, State Groundwater Acts, and urban boundaries (such as NCT of Delhi) may impose well-registration, spacing, or drilling restrictions.';
    } else {
      outcomeId = 'cautious_general_exemption';
      headline = 'Cautiously likely exempt from central NOC — verify State registration & rig rules';
      plainExplanation =
        'Groundwater extraction strictly for traditional agricultural irrigation is broadly exempt from CGWA NOC requirements, though State-level well registration, depth limits, or rig permissions may still apply.';
    }
    exemptionCaveats.push(
      'Exemption covers traditional farming irrigation only.',
      'Diverting agricultural borewell water to commercial aquaculture, bottling, construction, tanker resale, or industrial processing voids the exemption immediately.',
      'Always verify local spacing, rig-registration, and notified-area rules with your State/District office.',
    );
  } else if (usageCategory === 'msme_small') {
    outcomeId = 'conditional_verify_exemption';
    headline = 'Check daily volume threshold & local authority rules carefully';
    plainExplanation =
      'Central guidance references specific exemptions for low-volume MSMEs (<10 Cum/day) and drinking/domestic drawal up to 5 Cum/day under S.O. 1509(E), but eligibility depends on active official verification, exact unit classification, and whether a State Authority enforces stricter rules.';
    exemptionCaveats.push(
      'Do NOT treat a 10 Cum/day or 5 Cum/day summary as a blanket exemption without verifying the active official order and your State Act.',
      'Notified/over-exploited areas, self-declarations, or municipal trade licences may require additional documentation.',
      'Exceeding the threshold or operating without registration risks Environmental Compensation (EC).',
    );
  } else if (
    usageCategory === 'bulk_water_tanker' ||
    usageCategory === 'commercial_bottled_packaged'
  ) {
    outcomeId = isNotifiedOrStressed ? 'restricted_verify_ban_or_noc' : 'required_check_portal';
    headline = isNotifiedOrStressed
      ? 'Strictly regulated / possibly restricted in stressed or notified areas'
      : 'Permission / NOC & strict compliance typically required';
    plainExplanation =
      'Commercial bulk water supply (private tankers) and bottled/packaged drinking water extraction are closely regulated and excluded from general domestic/agricultural exemptions. Amendment S.O. 1509(E) and State orders add strict compliance checks.';
    exemptionCaveats.push(
      'No domestic or agricultural exemption applies to commercial water sale or bottling.',
      'Confirm whether commercial extraction is prohibited outright in Critical, Over-Exploited, or Notified zones.',
      'Flow meters, water audits, quality testing, and transport permits (e.g., Goa WRD) may apply.',
    );
  } else if (
    usageCategory === 'industry' ||
    usageCategory === 'infrastructure' ||
    usageCategory === 'mining'
  ) {
    outcomeId = isNotifiedOrStressed ? 'restricted_verify_ban_or_noc' : 'required_check_portal';
    headline = isNotifiedOrStressed
      ? 'Formal NOC required — check notified/over-exploited restrictions first'
      : 'Formal NOC / State permission typically required';
    plainExplanation =
      'Industrial units, infrastructure projects (including hotels, hospitals, malls, and construction dewatering), and mining operations typically require prior groundwater NOC from CGWA or the relevant State Authority, with strict compliance conditions.';
    exemptionCaveats.push(
      'Under CGWA S.O. 1509(E), verify the narrow drinking/domestic-only exemption (≤5 Cum/day) before claiming any relief — process, cooling, construction, or greenbelt drawal is NOT covered.',
      'Expect conditions covering digital flow meters, telemetry, piezometers, RWH/recharge structures, and commercial water audits.',
      'Unpermitted or post-expiry extraction exposes entities to Environmental Compensation (EC).',
    );
  } else {
    outcomeId = 'conditional_verify_exemption';
    headline = 'Institutional / public use — verify volume, ownership & local Act';
    plainExplanation =
      'Schools, colleges, and public institutions may face different treatment for drinking vs hostel/campus/landscape extraction depending on daily volume and State/local orders.';
    exemptionCaveats.push(
      'Verify drinking-only vs total campus consumption directly with the competent authority.',
      'Rainwater harvesting obligations frequently apply under municipal/building bye-laws.',
    );
  }

  const renewalNote =
    borewellStatus === 'renewal_due'
      ? isStateIndependent
        ? 'Check your State Authority portal immediately for renewal lead times and penalty rules. Do NOT assume CGWA’s 90-day deemed-extension clause applies here.'
        : 'Where CGWA S.O. 3289(E) governs, submit renewal at least 90 days before expiry with compliance reports (Clause 11.0(i)). Late filings lose deemed-extension protection and risk EC penalties.'
      : borewellStatus === 'proposed_new'
        ? 'Do NOT drill before checking prior permission, rig registration, and notified-area status on the official authority portal.'
        : borewellStatus === 'existing_unregistered'
          ? 'Verify current existing-well registration or regularization windows before operating or modifying an unregistered borewell.'
          : 'Confirm exact borewell/NOC status on the official portal — this guide has no live NOC lookup.';

  const relevantObligations = COMPLIANCE_OBLIGATIONS.filter((ob) => {
    const matchesUse = ob.appliesTo.includes('all') || ob.appliesTo.includes(usageCategory);
    const matchesStatus = ob.statuses.includes('all') || ob.statuses.includes(borewellStatus);
    return matchesUse && matchesStatus;
  }).map((ob) => {
    const src = getSourceById(ob.sourceId);
    return {
      ...ob,
      source: src,
      freshness: evaluateSourceFreshness(src, referenceDate),
    };
  });

  const applicableRules = RULE_FEE_DEADLINES.filter((rule) => {
    if (isStateIndependent && rule.appliesToCentralOnly) return false;
    return true;
  }).map((rule) => {
    const src = getSourceById(rule.sourceId);
    return {
      ...rule,
      source: src,
      freshness: evaluateSourceFreshness(src, referenceDate),
    };
  });

  const nonVerifiedSourceFlags = sources
    .filter((s) => s.freshness.status !== 'verified')
    .map((s) => `${s.title}: ${s.freshness.status} (${s.freshness.reason})`);

  const assumptions = [
    profile.jurisdictionAssumptions,
    stressZone === 'unknown'
      ? 'Assessment unit stress category is set to Unknown — verify Safe / Semi-Critical / Critical / Over-Exploited / Saline / Notified status on IN-GRES / CGWB / State maps.'
      : `Selected assessment unit category (${stressZone.replace('_', ' ')}) is self-declared and unverified against live official maps.`,
    'This guide cannot verify borewell legality, NOC authenticity, aquifer yield, or exemption eligibility.',
  ];

  if (isDualOverlap) {
    assumptions.push(
      'Dual/overlapping jurisdiction applies: confirm written clarity between State/local authorities and CGWA Regional Office.',
    );
  }

  return {
    profile,
    outcomeId,
    headline,
    plainExplanation,
    exemptionCaveats,
    renewalNote,
    assumptions,
    conflictWarning: profile.conflictWarning,
    hasSafetyHazard: Boolean(hasSafetyHazard),
    sources,
    relevantObligations,
    applicableRules,
    nonVerifiedSourceFlags,
    referenceDate: isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE,
  };
}

/**
 * Evaluates a user-entered NOC expiry date against `referenceDate`.
 * Strictly scopes the 90-day deemed-extension note to CGWA-regulated jurisdictions.
 */
export function evaluateRenewalWindow({
  expiryDate = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
  frameworkType = 'central_cgwa',
} = {}) {
  if (!expiryDate) {
    return {
      status: 'empty',
      daysRemaining: null,
      message: 'Enter an NOC expiry date (YYYY-MM-DD) to check how close it is to the renewal window.',
    };
  }
  if (!isValidIsoDate(expiryDate)) {
    return {
      status: 'invalid',
      daysRemaining: null,
      message: 'Enter a real calendar date in YYYY-MM-DD format (for example 2027-06-30).',
    };
  }
  const ref = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const daysRemaining = daysBetweenIsoDates(ref, expiryDate);

  if (daysRemaining < 0) {
    return {
      status: 'expired',
      daysRemaining,
      message: `Expired ${Math.abs(daysRemaining)} day${Math.abs(daysRemaining) === 1 ? '' : 's'} ago (relative to ${ref}). Continued unpermitted extraction may trigger Environmental Compensation; verify immediately with the competent authority.`,
    };
  }

  if (frameworkType === 'state_authority' || frameworkType === 'unknown') {
    return {
      status: daysRemaining <= 90 ? 'urgent_verify_state' : 'upcoming_verify_state',
      daysRemaining,
      message: `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining until expiry. State-specific renewal deadlines are not verified in this catalog — do NOT assume CGWA’s 90-day window or deemed-extension clause applies.`,
    };
  }

  if (daysRemaining <= 90) {
    return {
      status: 'urgent_window',
      daysRemaining,
      message: `Inside the final 90-day window (${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining). Under CGWA Clause 11.0(i), renewals should be filed >=90 days before expiry with compliance reports — late filings risk losing deemed-extension protection.`,
    };
  }

  return {
    status: 'on_track',
    daysRemaining,
    message: `${daysRemaining} days remaining (${daysRemaining - 90} days before the CGWA 90-day pre-expiry filing mark). Gather flow-meter logs, RWH maintenance records, and water-audit requirements early.`,
  };
}

/**
 * Filters evidence checklist items for a given complaint issue type.
 */
export function getEvidenceChecklistForIssue(issueType) {
  return EVIDENCE_CHECKLIST_ITEMS.filter(
    (item) => item.issues.includes('all') || item.issues.includes(issueType),
  );
}

/**
 * Filters the official source directory by jurisdiction, freshness status, and search query.
 */
export function filterOfficialSources({
  query = '',
  statusFilter = 'all',
  jurisdictionFilter = 'all',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const q = String(query || '').trim().toLowerCase();
  return OFFICIAL_SOURCES.map((src) => ({
    ...src,
    freshness: evaluateSourceFreshness(src, referenceDate),
  })).filter((src) => {
    if (statusFilter !== 'all' && src.freshness.status !== statusFilter) return false;
    if (jurisdictionFilter === 'CENTRAL' && src.stateId !== 'CENTRAL') return false;
    if (
      jurisdictionFilter !== 'all' &&
      jurisdictionFilter !== 'CENTRAL' &&
      src.stateId !== jurisdictionFilter
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      src.title,
      src.authority,
      src.jurisdiction,
      src.summary,
      src.caveats,
      src.conflictNote || '',
      src.url || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Summarizes freshness status counts across the entire source catalog.
 */
export function summarizeSourceHealth(referenceDate = DEFAULT_REFERENCE_DATE) {
  const counts = {
    verified: 0,
    aging: 0,
    stale: 0,
    expired: 0,
    conflicting: 0,
    missing: 0,
    unavailable: 0,
  };
  for (const src of OFFICIAL_SOURCES) {
    const { status } = evaluateSourceFreshness(src, referenceDate);
    counts[status] = (counts[status] || 0) + 1;
  }
  return counts;
}

/**
 * Creates a sanitized, timestamped local entry object.
 */
export function createLocalEntry(normalizedInput, nowIso = new Date().toISOString()) {
  const id = `gw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return sanitizeEntryForStorage({
    ...normalizedInput,
    id,
    isIllustrativeSample: false,
    officiallyConfirmed: false,
    submittedByPlatform: false,
    updatedAt: nowIso,
  });
}

/**
 * Builds a privacy-safe plain-text complaint/compliance draft clearly stamped
 * as `DRAFT ONLY — NOT SUBMITTED`.
 */
export function buildRedactedComplaintDraft(entry) {
  const profile = getStateProfileById(entry.stateId);
  const issue = COMPLAINT_ISSUES.find((i) => i.id === entry.issueType);
  const usage = USAGE_CATEGORIES.find((u) => u.id === entry.usageCategory);
  const cleanLabel = redactGroundwaterNote(entry.publicLabel || '', { max: 120, multiline: false }).text;
  const cleanNotes = redactGroundwaterNote(entry.notes || '', { max: 700, multiline: true }).text;
  const lines = [
    '============================================================',
    'DRAFT ONLY — NOT SUBMITTED BY CIVIC HELP SETU',
    'Independent informational platform — no government affiliation',
    '============================================================',
    `Local Masked Ref: ${entry.maskedRef || 'N/A'}`,
    `Kind: ${entry.entryKind === 'compliance_check' ? 'Compliance Verification Note' : 'Suspected Illegal Groundwater Extraction Note'}`,
    `Jurisdiction: ${profile.label}`,
    `Competent Authorities to Verify: ${profile.complaintAuthorities.join(' | ')}`,
    `Public Landmark / Label: ${cleanLabel || 'N/A'}`,
    `Usage Category: ${usage ? usage.label : entry.usageCategory}`,
    entry.entryKind === 'illegal_extraction_note'
      ? `Suspected Issue: ${issue ? issue.label : entry.issueType}`
      : null,
    `Observed Date: ${entry.observedDate || 'N/A'}`,
    entry.approxCoords ? `Approx. Rounded Coordinates (<=3 dec): ${entry.approxCoords}` : null,
    `Current Local Tracking Stage: ${entry.stage}`,
    `Status Disclaimer: local_draft_unverified (officiallyConfirmed: false)`,
    '',
    'Factual Public-Vantage Summary (auto-redacted):',
    cleanNotes || '(No notes entered)',
    '',
    'Before submitting on an official `.gov.in` / `.nic.in` portal:',
    '- Confirm the exact block/taluk category and competent authority.',
    '- Do not include Aadhaar, PAN, bank details, or private accusations you cannot substantiate.',
    '- Save the official portal acknowledgement number securely outside public tools.',
    `Catalog version: ${GUIDE_META.ruleVersion} | Last review: ${GUIDE_META.lastCatalogReviewDate}`,
  ].filter((line) => line !== null);
  return lines.join('\n');
}

/**
 * Generates sanitized JSON export text.
 */
export function exportEntriesAsJson(entries) {
  const safeList = (Array.isArray(entries) ? entries : []).map((e) => sanitizeEntryForStorage(e));
  return JSON.stringify(
    {
      schema: 'chs.groundwater_extraction_permission_guide.export.v1',
      ruleVersion: GUIDE_META.ruleVersion,
      exportedAt: new Date().toISOString(),
      disclaimer: GUIDE_META.disclaimer,
      submittedByPlatform: false,
      officiallyConfirmed: false,
      entries: safeList,
    },
    null,
    2,
  );
}

/**
 * Generates formula-safe (CWE-1236) CSV export text.
 */
export function exportEntriesAsCsv(entries) {
  const headers = [
    'maskedRef',
    'dataKind',
    'entryKind',
    'stateId',
    'usageCategory',
    'issueType',
    'stage',
    'observedDate',
    'approxCoords',
    'publicLabel',
    'notes',
    'officiallyConfirmed',
  ];
  const rows = [headers.map((h) => neutralizeCsvCell(h)).join(',')];
  for (const raw of Array.isArray(entries) ? entries : []) {
    const e = sanitizeEntryForStorage(raw);
    rows.push(
      [
        e.maskedRef,
        e.dataKind,
        e.entryKind,
        e.stateId,
        e.usageCategory,
        e.issueType,
        e.stage,
        e.observedDate,
        e.approxCoords,
        e.publicLabel,
        e.notes,
        'false',
      ]
        .map((cell) => neutralizeCsvCell(cell))
        .join(','),
    );
  }
  return rows.join('\n');
}

/**
 * Generates sanitized plain-text export across all local notes.
 */
export function exportEntriesAsTxt(entries) {
  const list = Array.isArray(entries) ? entries : [];
  if (list.length === 0) {
    return 'No local groundwater compliance or complaint notes to export.\n';
  }
  return list.map((e) => buildRedactedComplaintDraft(sanitizeEntryForStorage(e))).join('\n\n');
}

/**
 * Formats a privacy-safe markdown source-correction / gap report draft.
 */
export function formatGapReportMarkdown({ sourceId = '', stateId = '', issueKind = 'stale_or_broken', summary = '', officialUrlHint = '' }) {
  const cleanSummary = redactGroundwaterNote(summary, { max: 700, multiline: true }).text;
  const cleanHint = officialUrlHint && /^https:\/\//i.test(officialUrlHint.trim())
    ? officialUrlHint.trim()
    : '(none provided — only HTTPS official URLs allowed)';
  return [
    '### Source Review / Gap Report — Groundwater Guide (#7282)',
    `- **Issue Kind:** ${issueKind}`,
    `- **Source ID:** ${sourceId || 'N/A'}`,
    `- **State / UT:** ${stateId || 'N/A'}`,
    `- **Official HTTPS Reference:** ${cleanHint}`,
    `- **Catalog Version:** ${GUIDE_META.ruleVersion}`,
    '',
    '**Observed Gap / Conflict / Change (auto-redacted):**',
    cleanSummary,
    '',
    '_Draft generated locally by Civic Help Setu. No personal data was transmitted or submitted._',
  ].join('\n');
}

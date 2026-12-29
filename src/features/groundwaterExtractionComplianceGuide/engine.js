/**
 * Pure domain logic for the Groundwater Extraction Permission and
 * Borewell Compliance Guide (#6856).
 *
 * Covers:
 *  - Official source freshness evaluation (fresh / stale / missing / conflicting / unavailable / superseded / incomplete)
 *  - State, UT, district, assessment-unit, and use-category pathway resolution
 *  - Renewal filing window & overdue calculation
 *  - National vs. State rules comparison filtering
 *  - Safe JSON / formula-safe CSV exports
 *  - PII-scrubbed outdated-information report draft generation
 */

import {
  ASSESSMENT_UNITS,
  GUIDE_META,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
  USE_CATEGORIES,
} from './catalog.js';
import { escapeCsvCell, redactGroundwaterText, safeHttpsUrl, safeShareableHttpsUrl } from './privacy.js';
import { isValidIsoDate, parseIsoDateUtc } from './schema.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Evaluates source freshness and transparency state relative to referenceDate.
 */
export function evaluateSourceFreshness(
  source,
  referenceDate = GUIDE_META.referenceDate,
  staleAfterDays = GUIDE_META.staleAfterDays
) {
  if (!source || typeof source !== 'object') {
    return {
      code: 'incomplete',
      badge: 'Incomplete metadata',
      needsVerification: true,
      daysSinceVerified: null,
      detail: 'Source record is missing or unreadable.',
    };
  }

  const refMs = parseIsoDateUtc(referenceDate);
  const verMs = isValidIsoDate(source.lastVerifiedDate)
    ? parseIsoDateUtc(source.lastVerifiedDate)
    : null;
  const daysSinceVerified =
    refMs !== null && verMs !== null ? Math.floor((refMs - verMs) / MS_PER_DAY) : null;

  const hasSafeUrl = Boolean(safeHttpsUrl(source.url));

  if (source.dataStatus === 'unavailable') {
    return {
      code: 'unavailable',
      badge: 'Unavailable / Offline',
      needsVerification: true,
      daysSinceVerified,
      detail:
        'Official link is unavailable or discontinued. Do not assume an exemption or guess a replacement link.',
    };
  }

  if (source.dataStatus === 'conflicting') {
    return {
      code: 'conflicting',
      badge: 'Conflicting / Ambiguous',
      needsVerification: true,
      daysSinceVerified,
      detail:
        'Multiple portals or conflicting notices exist. Follow the stricter published rule until confirmed in writing by the competent authority.',
    };
  }

  if (source.dataStatus === 'superseded') {
    return {
      code: 'superseded',
      badge: 'Superseded (Legacy)',
      needsVerification: true,
      daysSinceVerified,
      detail:
        'Replaced by a newer portal or notification. Use the active replacement portal for new filings and record migration.',
    };
  }

  if (source.dataStatus === 'incomplete' || !verMs || (!hasSafeUrl && source.dataKind === 'official_reference')) {
    return {
      code: 'incomplete',
      badge: 'Incomplete metadata',
      needsVerification: true,
      daysSinceVerified,
      detail: !verMs
        ? 'Missing last-verified date — treat as unverified until reviewed against the official authority.'
        : 'Portal link, fee schedule, or district coverage is incomplete. Verify directly with the issuing authority.',
    };
  }

  if (source.dataStatus === 'stale' || (daysSinceVerified !== null && daysSinceVerified > staleAfterDays)) {
    return {
      code: 'stale',
      badge: `Stale (${daysSinceVerified ?? '>' + staleAfterDays}d ago)`,
      needsVerification: true,
      daysSinceVerified,
      detail: `Last verified over ${staleAfterDays} days ago. Re-check the live official portal for amendments.`,
    };
  }

  if (daysSinceVerified !== null && daysSinceVerified < 0) {
    return {
      code: 'incomplete',
      badge: 'Date check needed',
      needsVerification: true,
      daysSinceVerified,
      detail: 'Verification date is ahead of the reference date; verify catalog metadata.',
    };
  }

  return {
    code: 'verified',
    badge: 'Verified reference',
    needsVerification: false,
    daysSinceVerified,
    detail:
      daysSinceVerified === null
        ? 'Active HTTPS reference.'
        : `Verified ${daysSinceVerified} day${daysSinceVerified === 1 ? '' : 's'} ago against the reference snapshot.`,
  };
}

/**
 * Looks up hydrated official sources with freshness assessments for a list of IDs.
 */
export function resolveSourcesByIds(sourceIds = [], referenceDate = GUIDE_META.referenceDate) {
  const map = new Map(OFFICIAL_SOURCES.map((s) => [s.id, s]));
  return sourceIds
    .map((id) => map.get(id))
    .filter(Boolean)
    .map((source) => ({
      ...source,
      safeUrl: safeHttpsUrl(source.url),
      freshness: evaluateSourceFreshness(source, referenceDate),
    }));
}

/**
 * Resolves the regulator, permission pathway, renewal summary, reporting duties,
 * caveats, and point-of-use official sources for the user's selected scenario.
 */
export function resolvePermissionPathway(input, referenceDate = GUIDE_META.referenceDate) {
  const state =
    STATE_PROFILES.find((s) => s.code === input?.stateCode) ||
    STATE_PROFILES.find((s) => s.code === 'OTHER');
  const use =
    USE_CATEGORIES.find((u) => u.id === input?.useCategory) || USE_CATEGORIES[0];
  const assessment =
    ASSESSMENT_UNITS.find((a) => a.id === input?.assessmentUnit) ||
    ASSESSMENT_UNITS.find((a) => a.id === 'unknown');

  const notifiedArea = input?.notifiedArea || 'unknown';
  const wellType = input?.wellType || 'not_sure';
  const districtLabel = redactGroundwaterText(input?.districtLabel || '', {
    max: 80,
    multiline: false,
  });

  const kldRaw = input?.extractionKld;
  const parsedKld =
    kldRaw !== '' && kldRaw !== null && kldRaw !== undefined && Number.isFinite(Number(kldRaw))
      ? Number(kldRaw)
      : null;

  const isNationalCgwa = state.regime === 'national_cgwa';
  const isDelhiJoint = state.regime === 'ut_joint';
  const isFallback = state.regime === 'verify_jurisdiction';

  const alerts = [];
  const nextSteps = [];
  const reportingDuties = [];

  // Determine headline pathway label without giving a legal determination
  let pathwayBadge;
  let pathwayHeadline;
  let pathwayDetail = use.nationalSummary;

  if (isFallback) {
    pathwayBadge = 'Verify Jurisdiction First';
    pathwayHeadline = 'Confirm State SGWA vs. Central CGWA jurisdiction before proceeding';
    pathwayDetail =
      'This State or Union Territory does not have a dedicated profile in this guide yet. Do not assume an exemption or central rule applies until you confirm whether a State Ground Water Authority is notified.';
    alerts.push({
      severity: 'warning',
      title: 'Incomplete state coverage',
      message: state.conflictOrGapNote,
    });
  } else if (isDelhiJoint) {
    pathwayBadge = 'Prior Permission / District Review Likely';
    pathwayHeadline = 'Check DJB, DPCC, and your Revenue District Magistrate Advisory Committee';
    pathwayDetail =
      'NCT of Delhi enforces stricter joint directions (DJB / DPCC / District Magistrate / NGT orders). Do NOT rely on central CGWA individual-domestic exemptions in Delhi.';
    alerts.push({
      severity: 'warning',
      title: 'Joint UT & district-level rules apply',
      message: state.districtDifferences,
    });
  } else if (!isNationalCgwa) {
    pathwayBadge = 'State SGWA Pathway';
    pathwayHeadline = `Check ${state.name} (${state.regulator}) before applying centrally`;
    pathwayDetail = `${state.name} has a state-level framework (${state.legalFramework}). Central CGWA exemptions, fees, and 90-day deemed-extension terms do NOT automatically govern state permits. ${use.commonMisconception}`;
    if (state.conflictOrGapNote) {
      alerts.push({
        severity: state.dataStatus === 'conflicting' || state.dataStatus === 'stale' ? 'warning' : 'info',
        title: `Data caveat for ${state.name}`,
        message: state.conflictOrGapNote,
      });
    }
  } else {
    // National CGWA-regulated state
    if (
      use.id === 'individual_domestic' ||
      use.id === 'agriculture' ||
      (use.id === 'msme_under_10' && (parsedKld === null || parsedKld < 10)) ||
      (use.id === 'drinking_only_small_project' && (parsedKld === null || parsedKld <= 5))
    ) {
      pathwayBadge = 'Likely Exempt (Verify Local Rules)';
      pathwayHeadline = 'Generally exempt from CGWA NOC — verify conditions & local bylaws';
    } else if (use.id === 'msme_under_10' && parsedKld !== null && parsedKld >= 10) {
      pathwayBadge = 'Threshold Exceeded — NOC Likely Required';
      pathwayHeadline = 'Extraction ≥ 10 KLD exceeds the CGWA MSME exemption threshold';
      pathwayDetail =
        'Because your estimated extraction is 10 KLD or more, the MSME <10 KLD exemption generally does not apply under CGWA S.O. 3289(E). Review industrial/commercial NOC rules on Bhu-Neer.';
      alerts.push({
        severity: 'warning',
        title: 'Volume crosses 10 KLD threshold',
        message: 'Check full NOC, metering, and recharge conditions before extraction.',
      });
    } else if (use.id === 'drinking_only_small_project' && parsedKld !== null && parsedKld > 5) {
      pathwayBadge = 'Threshold Exceeded — Verify NOC';
      pathwayHeadline = 'Extraction > 5 KLD exceeds the S.O. 1509(E) domestic-only threshold';
      pathwayDetail =
        'The amendment S.O. 1509(E) exemption pathway covers drinking/domestic-only project drawal up to 5 KLD. Higher volumes require full pathway verification on Bhu-Neer.';
      alerts.push({
        severity: 'warning',
        title: 'Volume crosses 5 KLD threshold',
        message: 'Verify project NOC obligations on Bhu-Neer.',
      });
    } else if (use.id === 'packaged_drinking_water') {
      pathwayBadge = 'Strict NOC Required';
      pathwayHeadline = 'Packaged drinking water / bottling requires prior NOC & separate licences';
    } else if (use.id === 'group_housing' || use.id === 'public_drinking_water') {
      pathwayBadge = 'Conditional — Verify on Bhu-Neer';
      pathwayHeadline = 'Verify conditional exemption vs. NOC requirement for your volume and area';
    } else if (use.id === 'existing_well_regularization') {
      pathwayBadge = 'Verify Existing Well Status';
      pathwayHeadline = 'Check Bhu-Neer registration, NOCAP migration, and renewal status';
    } else {
      pathwayBadge = 'Prior NOC Likely Required';
      pathwayHeadline = 'Apply via Bhu-Neer under CGWA guidelines (confirm latest amendments)';
    }
  }

  // District / notified-area / assessment-unit overlays
  if (notifiedArea === 'notified') {
    alerts.push({
      severity: 'warning',
      title: 'Notified area selected',
      message:
        'Notified districts, blocks, taluks, or watersheds impose stricter rules — including mandatory registration of existing wells or bans on new extraction even where non-notified areas are exempt.',
    });
  } else if (notifiedArea === 'unknown') {
    alerts.push({
      severity: 'info',
      title: 'Notified-area status unknown',
      message:
        'Verify with your District Collector / SGWA / CGWA whether this block, taluk, or watershed is formally notified.',
    });
  }

  if (assessment.id === 'over_exploited' || assessment.id === 'critical') {
    alerts.push({
      severity: 'warning',
      title: `Assessment unit: ${assessment.label}`,
      message: assessment.guidance,
    });
  } else if (assessment.id === 'unknown' || assessment.id === 'saline') {
    alerts.push({
      severity: 'info',
      title: `Assessment unit: ${assessment.label}`,
      message: assessment.guidance,
    });
  }

  if (wellType === 'proposed_borewell') {
    nextSteps.push(
      'Check whether advance drilling notice, registered-rig requirement, or local building/municipal permission applies BEFORE drilling.'
    );
  } else if (wellType === 'existing_borewell') {
    nextSteps.push(
      'Check privately (offline) whether this existing borewell holds a registration, State NOC, or legacy NOCAP certificate requiring Bhu-Neer migration or renewal.'
    );
  } else {
    nextSteps.push(
      'Confirm whether the structure is an existing borewell/open well or a newly proposed abstraction point, as regularization and drilling rules differ.'
    );
  }

  nextSteps.push(
    districtLabel
      ? `Check district/block status for "${districtLabel}" on IN-GRES (ingres.iith.ac.in) and ${state.regulator} notices.`
      : `Check your block/taluk/mandal category on IN-GRES (ingres.iith.ac.in) and ${state.regulator} notices.`
  );
  nextSteps.push(`Review the official portal summary: ${state.portalSummary}`);
  nextSteps.push(
    `Confirm fee schedules and processing timelines directly on the official portal (${state.feeAndSla}).`
  );

  // Reporting duties summary
  reportingDuties.push(use.reportingSummary);
  if (parsedKld !== null && parsedKld >= 100 && isNationalCgwa) {
    reportingDuties.push(
      'High-volume alert (≥100 KLD): CGWA guidelines commonly mandate independent water audit reports, telemetry, and DWLR piezometer monitoring — confirm exact terms in your NOC letter.'
    );
  } else if (parsedKld !== null && parsedKld >= 10 && isNationalCgwa) {
    reportingDuties.push(
      'Volume ≥10 KLD: Expect tamper-proof digital flow meter, calibration certificates, and recharge/RWH compliance conditions (verify telemetry threshold on Bhu-Neer).'
    );
  }
  reportingDuties.push(state.validityNote);

  const sources = resolveSourcesByIds(state.sourceIds, referenceDate);
  const hasStaleOrUncertainSource = sources.some((s) => s.freshness.needsVerification);

  return {
    state,
    use,
    assessment,
    notifiedArea,
    wellType,
    districtLabel,
    extractionKld: parsedKld,
    pathwayBadge,
    pathwayHeadline,
    pathwayDetail,
    renewalSummary: isNationalCgwa ? use.renewalSummary : state.validityNote,
    reportingDuties,
    alerts,
    nextSteps,
    sources,
    hasStaleOrUncertainSource,
    limitationNote:
      'Navigation aid only — not a legal determination, permit decision, or guarantee of eligibility. Confirm exact obligations with the competent authority.',
  };
}

/**
 * Computes pre-expiry renewal window milestones from an NOC expiry date.
 * Defaults to the CGWA 90-day reference window (user-adjustable for state orders).
 */
export function calculateRenewalWindow({
  expiryDate,
  submissionDate = '',
  advanceDays = 90,
  referenceDate = GUIDE_META.referenceDate,
}) {
  const expiryMs = parseIsoDateUtc(expiryDate);
  const refMs = parseIsoDateUtc(referenceDate);
  if (expiryMs === null || refMs === null) {
    return { ok: false, error: 'Valid ISO expiry date (YYYY-MM-DD) is required.' };
  }
  const safeAdvance = Math.max(1, Math.min(365, Math.floor(Number(advanceDays) || 90)));
  const filingDeadlineMs = expiryMs - safeAdvance * MS_PER_DAY;
  const filingDeadlineDate = new Date(filingDeadlineMs).toISOString().slice(0, 10);
  const daysUntilExpiry = Math.round((expiryMs - refMs) / MS_PER_DAY);
  const daysUntilFilingDeadline = Math.round((filingDeadlineMs - refMs) / MS_PER_DAY);

  const subMs = submissionDate ? parseIsoDateUtc(submissionDate) : null;
  if (submissionDate && subMs === null) {
    return { ok: false, error: 'Submission date must be a valid ISO date (YYYY-MM-DD).' };
  }

  let status = 'on_track';
  let headline = 'Renewal window has not started yet';
  let guidance = `Plan compliance proofs (meter calibration, RWH logs, water audit if applicable) before ${filingDeadlineDate}.`;

  if (subMs !== null) {
    if (subMs <= filingDeadlineMs) {
      status = 'filed_on_time';
      headline = 'Filed within the advance renewal window';
      guidance =
        'Under CGWA reference guidelines, timely filing may allow deemed extension pending disposal — confirm status on Bhu-Neer or your State portal (State rules vary).';
    } else if (subMs <= expiryMs) {
      status = 'filed_late_before_expiry';
      headline = 'Filed after the advance deadline (before expiry)';
      guidance =
        'Check official notices on late-renewal processing fees or potential Environmental Compensation (EC) risk with your competent authority.';
    } else {
      status = 'filed_after_expiry';
      headline = 'Filed after NOC expiry — lapse risk';
      guidance =
        'Extraction after expiry without timely renewal may be treated as unpermitted. Confirm revival/EC instructions immediately with the competent authority.';
    }
  } else if (daysUntilExpiry < 0) {
    status = 'expired';
    headline = `Expired ${Math.abs(daysUntilExpiry)} day${Math.abs(daysUntilExpiry) === 1 ? '' : 's'} ago`;
    guidance =
      'Do not continue unpermitted extraction assuming deemed extension. Contact the competent authority immediately to check revival or compliance requirements.';
  } else if (daysUntilFilingDeadline <= 0) {
    status = 'window_open_overdue';
    headline = `Inside final ${safeAdvance}-day window (${daysUntilExpiry} day${daysUntilExpiry === 1 ? '' : 's'} to expiry)`;
    guidance =
      'The recommended advance filing date has passed. Gather compliance documents and submit on the official portal immediately.';
  }

  return {
    ok: true,
    expiryDate,
    filingDeadlineDate,
    advanceDays: safeAdvance,
    daysUntilExpiry,
    daysUntilFilingDeadline,
    status,
    headline,
    guidance,
    caveat:
      'Reference calculation only — verify exact deadline counting rules, deemed-extension eligibility, and state-specific advance notice windows on your NOC certificate and official portal.',
  };
}

/**
 * Filters state profiles for the National vs. State comparison matrix.
 */
export function filterStateMatrix(profiles = STATE_PROFILES, { regime = 'all', query = '', onlyCaveats = false } = {}) {
  const q = String(query || '').trim().toLowerCase();
  return profiles.filter((profile) => {
    if (regime !== 'all' && profile.regime !== regime) return false;
    if (onlyCaveats && !profile.conflictOrGapNote && profile.dataStatus === 'verified') {
      return false;
    }
    if (!q) return true;
    const haystack = [
      profile.name,
      profile.code,
      profile.regulator,
      profile.legalFramework,
      profile.districtDifferences,
      profile.portalSummary,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Summarizes official catalog freshness across all sources.
 */
export function summarizeCatalogHealth(
  sources = OFFICIAL_SOURCES,
  referenceDate = GUIDE_META.referenceDate
) {
  const counts = {
    total: sources.length,
    verified: 0,
    stale: 0,
    incomplete: 0,
    conflicting: 0,
    unavailable: 0,
    superseded: 0,
    illustrative: 0,
  };
  for (const source of sources) {
    if (source.dataKind === 'illustrative_edge_case') {
      counts.illustrative += 1;
    }
    const { code } = evaluateSourceFreshness(source, referenceDate);
    if (Object.prototype.hasOwnProperty.call(counts, code)) {
      counts[code] += 1;
    }
  }
  return counts;
}

/**
 * Exports compliance log entries as JSON string (already PII-redacted).
 */
export function buildComplianceExportJson(entries = []) {
  return JSON.stringify(
    {
      schema: 'civic-help-setu.groundwater-compliance-log.v1',
      catalogVersion: GUIDE_META.catalogVersion,
      exportedAt: new Date().toISOString(),
      disclaimer:
        'Browser-only informational notes; not submitted to any government portal. Personal and permit identifiers are redacted.',
      entries,
    },
    null,
    2
  );
}

/**
 * Exports compliance log entries as formula-injection-safe CSV.
 */
export function buildComplianceExportCsv(entries = []) {
  const headers = ['ID', 'Label', 'State', 'UseCategory', 'TaskType', 'Status', 'DueDate', 'Notes', 'CreatedAt'];
  const rows = [headers.map(escapeCsvCell).join(',')];
  for (const item of entries) {
    rows.push(
      [
        item.id,
        item.label,
        item.stateCode,
        item.useCategory,
        item.category,
        item.status,
        item.dueDate,
        item.notes,
        item.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return rows.join('\n');
}

/**
 * Builds a PII-scrubbed draft report for outdated, conflicting, or missing information.
 */
export function buildGapReportDraft(input) {
  const issueType = redactGroundwaterText(input?.issueType || 'outdated_notification', {
    max: 60,
    multiline: false,
  });
  const jurisdiction = redactGroundwaterText(input?.jurisdiction || '', {
    max: 100,
    multiline: false,
  });
  const description = redactGroundwaterText(input?.description || '', {
    max: 1000,
    multiline: true,
  });
  const suggestedUrl = input?.suggestedUrl ? safeShareableHttpsUrl(input.suggestedUrl) : '';

  const lines = [
    `[Groundwater Guide #6856] Data / Source Update Report`,
    `Catalog version: ${GUIDE_META.catalogVersion}`,
    `Issue type: ${issueType}`,
    `Affected jurisdiction: ${jurisdiction || 'Not specified'}`,
    `Suggested official HTTPS link: ${suggestedUrl || 'None provided'}`,
    ``,
    `Summary (sensitive identifiers scrubbed):`,
    description || 'No description provided.',
    ``,
    `Privacy check: Do not attach personal IDs, exact plot/khasra numbers, borewell numbers, or private contact details.`,
  ];
  return lines.join('\n');
}

/**
 * @file engine.js
 * @description Deterministic jurisdiction-aware reconciliation, freshness
 * evaluation, source filtering, and safe status routing logic for Issue #6938.
 */

import {
  AGING_AFTER_DAYS,
  DEFAULT_REFERENCE_DATE,
  GOVERNANCE_TIER_LABELS,
  LOCAL_BODY_TYPES,
  PAYMENT_CHANNELS,
  STALE_AFTER_DAYS,
  isIsoDate,
} from './schema.js';
import {
  CATALOG_METADATA,
  DOCUMENT_CHECKLIST,
  ESCALATION_PATHWAYS,
  OFFICIAL_SOURCES,
  RECONCILIATION_STAGES,
  STATE_PROFILES,
  STATUS_EXPLANATIONS,
} from './catalog.js';
import { isOfficialUrlAllowed } from './privacy.js';

export function daysBetweenIso(fromDate, toDate = DEFAULT_REFERENCE_DATE) {
  if (!isIsoDate(fromDate) || !isIsoDate(toDate)) return null;
  const start = Date.parse(`${fromDate}T00:00:00Z`);
  const end = Date.parse(`${toDate}T00:00:00Z`);
  return Math.floor((end - start) / 86_400_000);
}

export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const ageDays = daysBetweenIso(source?.lastVerifiedDate, referenceDate);
  const explicitStatus = source?.dataStatus || 'unavailable';

  if (['incomplete', 'conflicting', 'unavailable'].includes(explicitStatus)) {
    return {
      status: explicitStatus,
      ageDays,
      requiresCaution: true,
      badgeLabel:
        explicitStatus === 'incomplete'
          ? 'Incomplete'
          : explicitStatus === 'conflicting'
            ? 'Conflicting'
            : 'Unavailable',
    };
  }

  if (ageDays === null) {
    return {
      status: 'unavailable',
      ageDays: null,
      requiresCaution: true,
      badgeLabel: 'Unavailable',
    };
  }

  if (ageDays > STALE_AFTER_DAYS || explicitStatus === 'stale') {
    return {
      status: 'stale',
      ageDays,
      requiresCaution: true,
      badgeLabel: `Stale (>${STALE_AFTER_DAYS} days)`,
    };
  }

  if (ageDays > AGING_AFTER_DAYS || explicitStatus === 'aging') {
    return {
      status: 'aging',
      ageDays,
      requiresCaution: true,
      badgeLabel: `Aging (${ageDays}d ago)`,
    };
  }

  return {
    status: 'verified',
    ageDays,
    requiresCaution: false,
    badgeLabel: 'Verified',
  };
}

export function getSourceById(sourceId, referenceDate = DEFAULT_REFERENCE_DATE) {
  const found = OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
  if (!found) return null;
  const urlCheck = isOfficialUrlAllowed(found.url);
  return {
    ...found,
    safeUrl: urlCheck.allowed ? urlCheck.normalizedUrl : '',
    urlAllowed: urlCheck.allowed,
    freshness: evaluateSourceFreshness(found, referenceDate),
  };
}

export function filterOfficialSources({
  search = '',
  tier = 'all',
  status = 'all',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const q = String(search || '').trim().toLowerCase();
  return OFFICIAL_SOURCES.map((source) => {
    const urlCheck = isOfficialUrlAllowed(source.url);
    return {
      ...source,
      safeUrl: urlCheck.allowed ? urlCheck.normalizedUrl : '',
      urlAllowed: urlCheck.allowed,
      freshness: evaluateSourceFreshness(source, referenceDate),
    };
  }).filter((item) => {
    if (tier !== 'all' && item.tier !== tier) return false;
    if (status !== 'all' && item.freshness.status !== status) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.authority.toLowerCase().includes(q) ||
      item.geography.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q)
    );
  });
}

function getDiscrepancyGuidance(discrepancyType, channelId) {
  switch (discrepancyType) {
    case 'apbs_npci_failure':
      return {
        primaryTier: 'district',
        headline: 'Resolve NPCI / Aadhaar bank seeding before expecting re-push',
        summary:
          'Check which bank account is currently mapped as Active on myAadhaar/NPCI. Complete a DBT seeding request at your bank branch and submit a dated acknowledgement to the District Nodal Officer.',
        recommendedExplanationId: 'exp-uid-never-enable',
        primarySourceId: 'src-uidai-myaadhaar',
      };
    case 'partial_share_split':
      return {
        primaryTier: 'state',
        headline: 'Separate Central share and State share tracking',
        summary:
          'Split-funded scholarships often credit one component before the other. Check State portal bill numbers separately from PFMS DBT token dates and confirm the active cycle share rule.',
        recommendedExplanationId: 'exp-partial-share',
        primarySourceId: 'src-nsp',
      };
    case 'pfms_success_no_credit':
      return {
        primaryTier: 'central',
        headline: 'Audit mapped bank account and request UTR trace',
        summary:
          'APBS/DBT credits go to the NPCI-mapped bank account rather than necessarily the account typed on the form. Verify all open bank/post-office accounts and request a UTR credit trace from the bank.',
        recommendedExplanationId: 'exp-success-missing',
        primarySourceId: 'src-dbt-bharat',
      };
    case 'account_reversal_or_frozen':
      return {
        primaryTier: 'district',
        headline: 'Clear bank KYC / freeze before treasury re-initiation',
        summary:
          'Returned or reversed DBT credits require an active KYC-compliant account before the district/state nodal officer can include your claim in a re-payment batch.',
        recommendedExplanationId: 'exp-frozen-return',
        primarySourceId: 'src-pfms',
      };
    case 'portal_unavailable_or_stale':
      return {
        primaryTier: 'state',
        headline: 'Document conflicting screens safely without duplicating applications',
        summary:
          'Portals sync on batch schedules and can display stale or blank data. Record dated status phrases, check official notices, and avoid submitting a duplicate application.',
        recommendedExplanationId: 'exp-conflicting-dates',
        primarySourceId: 'src-bihar-pms',
      };
    case 'pending_at_pfms':
    default:
      if (channelId === 'state_treasury_non_pfms') {
        return {
          primaryTier: 'state',
          headline: 'Check State Treasury / IFMS bill instead of relying only on PFMS',
          summary:
            'Because this payment route may disburse through a State Treasury bill, PFMS can legitimately show "No Records Found". Check the state portal treasury bill status and District Nodal Officer first.',
          recommendedExplanationId: 'exp-no-record',
          primarySourceId: 'src-pfms',
        };
      }
      return {
        primaryTier: channelId === 'nsp_pfms' ? 'central' : 'state',
        headline: 'Confirm bill generation before PFMS token lookup',
        summary:
          'Verify that your institute and district nodal officer have pushed the verified bill forward. PFMS only displays records after the sanctioning authority uploads the payment file.',
        recommendedExplanationId: 'exp-no-record',
        primarySourceId: 'src-pfms',
      };
  }
}

export function buildReconciliationPlan({
  stateCode = 'MH',
  localBodyType = 'gram_panchayat',
  channelId = 'state_pfms_integrated',
  discrepancyType = 'pending_at_pfms',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const profile =
    STATE_PROFILES.find((item) => item.code === stateCode) || STATE_PROFILES[0];
  const localBody =
    LOCAL_BODY_TYPES.find((item) => item.id === localBodyType) || LOCAL_BODY_TYPES[0];
  const channel =
    PAYMENT_CHANNELS.find((item) => item.id === channelId) || PAYMENT_CHANNELS[0];

  const statePortalSource = getSourceById(profile.portalSourceId, referenceDate);
  const grievanceSource = getSourceById(profile.grievanceSourceId, referenceDate);
  const pfmsSource = getSourceById('src-pfms', referenceDate);
  const nspSource = getSourceById('src-nsp', referenceDate);

  const guidance = getDiscrepancyGuidance(discrepancyType, channel.id);
  const guidanceSource = getSourceById(guidance.primarySourceId, referenceDate);
  const matchedExplanation =
    STATUS_EXPLANATIONS.find((item) => item.id === guidance.recommendedExplanationId) ||
    STATUS_EXPLANATIONS[0];

  const localBodyRole =
    localBody.id === 'municipal_corporation' || localBody.id === 'municipality_town'
      ? `Urban Local Body (${localBody.label}) & ward offices may assist with domicile/income attestation or civic helpdesks; scholarship verification and payout remain with your Institute Nodal Officer and District/State departments.`
      : localBody.id === 'district_autonomous'
        ? `Autonomous District / Tribal Block offices (${localBody.label}) may coordinate community outreach and tribal welfare certificate support; confirm active payout routing with the Project Officer / District Nodal Officer.`
        : `Rural local body (${localBody.label}) assists with supporting residence/income attestation and outreach notices; scholarship disbursement is strictly managed by Institute, District, State, and Central/PFMS authorities.`;

  const tierBreakdown = [
    {
      tier: 'central',
      label: GOVERNANCE_TIER_LABELS.central,
      authority: nspSource?.authority || 'MoE / CGA / DBT Mission',
      responsibility:
        'Hosts NSP verification, PFMS token tracking, APBS validation, and CPGRAMS escalation for Central Sector schemes.',
      source: channel.id === 'nsp_pfms' ? nspSource : pfmsSource,
    },
    {
      tier: 'state',
      label: GOVERNANCE_TIER_LABELS.state,
      authority: profile.stateAuthority,
      responsibility: `${profile.portalName} administration, sanction orders, treasury bill push, and share-split reconciliation. ${profile.shareSplitNote}`,
      source: statePortalSource,
    },
    {
      tier: 'district',
      label: GOVERNANCE_TIER_LABELS.district,
      authority: profile.districtAuthority,
      responsibility:
        'District scrutiny, bill forwarding, re-payment batches for failed/returned credits, and Lead District Manager bank coordination.',
      source: grievanceSource,
    },
    {
      tier: 'local_body',
      label: GOVERNANCE_TIER_LABELS.local_body,
      authority: `${localBody.label} & Institute Nodal Officer`,
      responsibility: `${localBodyRole} ${profile.localBodyNote}`,
      source: nspSource,
    },
  ];

  const relevantDocuments = DOCUMENT_CHECKLIST.filter(
    (doc) =>
      doc.requiredFor === 'all' ||
      doc.requiredFor === discrepancyType ||
      (doc.requiredFor === 'pfms' && channel.id !== 'state_treasury_non_pfms'),
  );

  const cautions = [];
  if (profile.caveat) {
    cautions.push(profile.caveat);
  }
  if (statePortalSource?.freshness?.requiresCaution) {
    cautions.push(
      `State portal metadata status is "${statePortalSource.freshness.badgeLabel}" (last verified ${statePortalSource.lastVerifiedDate}). Confirm live rules directly on ${profile.portalName}.`,
    );
  }
  if (channel.id === 'dual_portal_conflict' || discrepancyType === 'portal_unavailable_or_stale') {
    cautions.push(
      'Conflicting or unavailable status detected: do not submit duplicate scholarship applications. Capture dated status labels (masked) and verify with the District Nodal Officer.',
    );
  }
  if (guidanceSource?.freshness?.requiresCaution) {
    cautions.push(
      `Primary guidance source (${guidanceSource.title}) is flagged "${guidanceSource.freshness.badgeLabel}".`,
    );
  }

  return {
    ruleVersion: CATALOG_METADATA.ruleVersion,
    referenceDate,
    stateProfile: profile,
    localBody,
    channel,
    discrepancyType,
    guidance,
    guidanceSource,
    matchedExplanation,
    tierBreakdown,
    relevantDocuments,
    stages: RECONCILIATION_STAGES,
    escalations: ESCALATION_PATHWAYS.map((step) => ({
      ...step,
      source: getSourceById(step.sourceId, referenceDate),
    })),
    cautions,
    dataStatus: statePortalSource?.freshness?.status || 'unavailable',
  };
}

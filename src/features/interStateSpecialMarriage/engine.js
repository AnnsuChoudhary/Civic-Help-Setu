/**
 * @file engine.js
 * @description Pure deterministic jurisdiction routing, source-freshness audit,
 * document selection, stage filtering, tracker export, and correction-draft
 * helpers for Issue #6929.
 */

import {
  DOCUMENT_CHECKLIST,
  OFFICIAL_SOURCES,
  PROCEDURES,
  PROCESS_STAGES,
  STATE_PROFILES,
} from './catalog.js';
import {
  AGING_AFTER_DAYS,
  CATALOG_RULE_VERSION,
  DATA_QUALITY_STATUSES,
  DEFAULT_REFERENCE_DATE,
  LOCAL_BODY_TYPES,
  RESIDENCY_DURATIONS,
  STALE_AFTER_DAYS,
  daysBetweenIsoDates,
  isValidIsoDate,
} from './schema.js';
import {
  safeHttpsUrl,
  sanitizeCorrectionDraftInput,
  sanitizeTrackerEntry,
} from './privacy.js';

/**
 * Evaluates source freshness and data-quality cautions transparently.
 *
 * Precedence:
 * 1. Explicit `unavailable`, `conflicting`, or `incomplete` flags override age.
 * 2. Missing/invalid `lastVerifiedDate` => `incomplete`.
 * 3. Age > STALE_AFTER_DAYS => `stale`.
 * 4. Age > AGING_AFTER_DAYS => `aging`.
 * 5. Otherwise => `verified`.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const refDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const reported = source?.reportedStatus || DATA_QUALITY_STATUSES.VERIFIED;
  const verifiedDate = source?.lastVerifiedDate || '';
  const ageDays = verifiedDate ? daysBetweenIsoDates(verifiedDate, refDate) : null;

  if (reported === DATA_QUALITY_STATUSES.UNAVAILABLE) {
    return {
      status: DATA_QUALITY_STATUSES.UNAVAILABLE,
      label: 'Unavailable (Use Offline Fallback)',
      daysSinceVerified: ageDays,
      needsCaution: true,
      summary:
        'Online portal or automated record check may be unavailable. Use the listed physical office fallback and collect a dated paper receipt.',
    };
  }

  if (reported === DATA_QUALITY_STATUSES.CONFLICTING) {
    return {
      status: DATA_QUALITY_STATUSES.CONFLICTING,
      label: 'Conflicting Guidance Flagged',
      daysSinceVerified: ageDays,
      needsCaution: true,
      summary:
        'Conflicting district-level practices or circulars have been flagged. Request written confirmation of the operative official rule before filing.',
    };
  }

  if (reported === DATA_QUALITY_STATUSES.INCOMPLETE || !isValidIsoDate(verifiedDate)) {
    return {
      status: DATA_QUALITY_STATUSES.INCOMPLETE,
      label: 'Incomplete Metadata',
      daysSinceVerified: ageDays,
      needsCaution: true,
      summary:
        'Verification date or rule citation is incomplete. Confirm current procedures, forms, and fees directly with the official registrar.',
    };
  }

  if (ageDays !== null && ageDays < 0) {
    return {
      status: DATA_QUALITY_STATUSES.INCOMPLETE,
      label: 'Date Check Needed',
      daysSinceVerified: ageDays,
      needsCaution: true,
      summary:
        'Last-verified date is ahead of the active reference date. Re-check source metadata with the official portal.',
    };
  }

  if (ageDays !== null && ageDays > STALE_AFTER_DAYS) {
    return {
      status: DATA_QUALITY_STATUSES.STALE,
      label: `Stale (>${STALE_AFTER_DAYS} days)`,
      daysSinceVerified: ageDays,
      needsCaution: true,
      summary: `Last verified ${ageDays} days ago. Rules, fees, or portal steps may have changed — confirm directly with the official office.`,
    };
  }

  if (ageDays !== null && ageDays > AGING_AFTER_DAYS) {
    return {
      status: DATA_QUALITY_STATUSES.AGING,
      label: `Aging (${ageDays} days ago)`,
      daysSinceVerified: ageDays,
      needsCaution: true,
      summary: `Last verified ${ageDays} days ago. Double-check for newer circulars or appointment slot changes.`,
    };
  }

  return {
    status: DATA_QUALITY_STATUSES.VERIFIED,
    label: 'Verified Snapshot',
    daysSinceVerified: ageDays ?? 0,
    needsCaution: false,
    summary: `Checked ${ageDays ?? 0} day(s) before reference date ${refDate}. Still verify live fees and slots on the official portal.`,
  };
}

export function enrichSource(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  return {
    ...source,
    safeUrl: safeHttpsUrl(source.sourceUrl),
    freshness: evaluateSourceFreshness(source, referenceDate),
  };
}

export function summarizeSourceHealth(sources = OFFICIAL_SOURCES, referenceDate = DEFAULT_REFERENCE_DATE) {
  const counts = {
    total: 0,
    verified: 0,
    aging: 0,
    stale: 0,
    incomplete: 0,
    conflicting: 0,
    unavailable: 0,
  };

  for (const source of sources) {
    counts.total += 1;
    const { status } = evaluateSourceFreshness(source, referenceDate);
    if (status in counts) {
      counts[status] += 1;
    }
  }

  return counts;
}

export function filterOfficialSources(
  sources = OFFICIAL_SOURCES,
  {
    query = '',
    tier = 'ALL',
    stateCode = 'ALL',
    status = 'ALL',
    referenceDate = DEFAULT_REFERENCE_DATE,
  } = {},
) {
  const normalizedQuery = String(query || '').trim().toLowerCase();

  return sources
    .map((source) => enrichSource(source, referenceDate))
    .filter((source) => {
      if (tier && tier !== 'ALL' && source.tier !== tier) return false;
      if (stateCode && stateCode !== 'ALL') {
        const matchesState =
          source.stateCode === stateCode || source.stateCode === 'ALL';
        if (!matchesState) return false;
      }
      if (status && status !== 'ALL' && source.freshness.status !== status) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = [
          source.title,
          source.authority,
          source.geography,
          source.ruleVersion,
          source.caveat,
          source.sourceUrl,
          source.stateCode,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
}

function getLocalBodyGuidance(localBodyType, procedureId, stateProfile) {
  const isSma =
    procedureId === 'sma_chapter_2' || procedureId === 'sma_chapter_3';
  const isForeign = procedureId === 'foreign_marriage_awareness';

  if (isForeign) {
    return {
      tierLabel: 'Consular / District Marriage Officer',
      officeName: 'Indian Mission / Consulate (abroad) or District Marriage Officer (India)',
      note: 'Local municipal or panchayat offices do NOT handle Foreign Marriage Act consular solemnisations.',
    };
  }

  if (isSma) {
    return {
      tierLabel: 'District Authority (Overrides Local Body)',
      officeName: `Designated District Marriage Officer (SDM / Sub-Registrar / ADM) — ${stateProfile.name}`,
      note: 'Special Marriage Act proceedings are handled by appointed district Marriage Officers, NOT by municipal ward registrars or Gram Panchayats, even inside city or village limits.',
    };
  }

  switch (localBodyType) {
    case 'municipal_corporation':
      return {
        tierLabel: 'Urban Local Body — Municipal Corporation',
        officeName: `Ward Marriage Registrar or Sub-Registrar (${stateProfile.name})`,
        note: stateProfile.localBodyHandling,
      };
    case 'municipality_council':
      return {
        tierLabel: 'Urban Local Body — Municipality / Town Council',
        officeName: `Municipal Registrar / Local Sub-Registrar (${stateProfile.name})`,
        note: 'Confirm whether your municipality issues certificates under the State Compulsory Marriage Act or redirects HMA filings to the Sub-Registrar.',
      };
    case 'gram_panchayat':
      return {
        tierLabel: 'Rural Local Body — Gram Panchayat',
        officeName: `Gram Panchayat Secretary / Talati / Local Registrar (${stateProfile.name})`,
        note: 'In states like Kerala (K-Smart) and Gujarat (Talati), rural local bodies register already solemnised marriages under state rules. In other states, you may need the Taluk Sub-Registrar or SDM.',
      };
    case 'cantonment_board':
      return {
        tierLabel: 'Special Local Body — Cantonment Board',
        officeName: `Cantonment Board Office / Jurisdictional District Registrar (${stateProfile.name})`,
        note: 'Cantonment areas often have distinct civil boundaries. Verify directly whether the Cantonment Board holds marriage-registration powers or routes to the adjacent District Sub-Registrar.',
      };
    default:
      return {
        tierLabel: 'Local Body Confirmation Needed',
        officeName: stateProfile.primaryAuthority,
        note: 'Local-body vs. district-registrar routing depends on your exact ward or village boundary. Confirm with the District Registrar before submitting.',
      };
  }
}

/**
 * Builds a complete, jurisdiction-aware workflow plan for the selected
 * states, procedure, local-body tier, residence duration, and safety context.
 */
export function buildJurisdictionPlan({
  partyAStateCode = 'DL',
  partyBStateCode = 'KA',
  filingStateCode = 'DL',
  localBodyType = 'municipal_corporation',
  procedureId = 'sma_chapter_2',
  residencyDuration = 'at_least_30_days',
  safetyConcern = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const findState = (code) =>
    STATE_PROFILES.find((s) => s.code === code) ||
    STATE_PROFILES.find((s) => s.code === 'OTHER');

  const partyAState = findState(partyAStateCode);
  const partyBState = findState(partyBStateCode);
  const filingState = findState(filingStateCode);
  const procedure =
    PROCEDURES.find((p) => p.id === procedureId) || PROCEDURES[0];
  const residency =
    RESIDENCY_DURATIONS.find((r) => r.id === residencyDuration) ||
    RESIDENCY_DURATIONS[0];
  const localBodyOption =
    LOCAL_BODY_TYPES.find((l) => l.id === localBodyType) || LOCAL_BODY_TYPES[4];

  const partiesInDifferentStates = partyAState.code !== partyBState.code;
  const filingOutsidePartyAState = filingState.code !== partyAState.code;
  const filingOutsidePartyBState = filingState.code !== partyBState.code;
  const isInterState =
    partiesInDifferentStates || filingOutsidePartyAState || filingOutsidePartyBState;

  const isSma =
    procedure.id === 'sma_chapter_2' || procedure.id === 'sma_chapter_3';
  const requiresOtherDistrictForwarding =
    isSma && (filingOutsidePartyAState || filingOutsidePartyBState);

  const localBodyGuidance = getLocalBodyGuidance(
    localBodyOption.id,
    procedure.id,
    filingState,
  );

  // Gather point-of-use official sources (central + filing state + escalation)
  const sourceById = new Map(OFFICIAL_SOURCES.map((s) => [s.id, s]));
  const pickedIds = new Set();

  if (procedure.id === 'sma_chapter_2' || procedure.id === 'sma_chapter_3') {
    pickedIds.add('src-central-sma');
  } else if (procedure.id === 'hma_section_8') {
    pickedIds.add('src-central-hma');
  } else {
    pickedIds.add('src-central-sma');
    pickedIds.add('src-central-hma');
  }

  for (const id of filingState.primarySourceIds || []) {
    pickedIds.add(id);
  }
  pickedIds.add('src-in-services');
  if (filingState.code === 'OTHER') {
    pickedIds.add('src-in-igod');
  }

  const relevantSources = Array.from(pickedIds)
    .map((id) => sourceById.get(id))
    .filter(Boolean)
    .map((source) => enrichSource(source, referenceDate));

  const cautions = [];

  // Data-quality / freshness cautions for the filing state's sources
  for (const src of relevantSources) {
    if (src.freshness.needsCaution) {
      cautions.push({
        level: src.freshness.status,
        title: `${src.title} — ${src.freshness.label}`,
        detail: src.freshness.summary,
      });
    }
  }

  if (filingState.dataStatus === 'conflicting') {
    cautions.push({
      level: 'conflicting',
      title: `Conflicting District Rules Noted in ${filingState.name}`,
      detail: filingState.localOverrideNote,
    });
  }

  if (isSma && residency.meetsSmaNoticeThreshold === false) {
    cautions.push({
      level: 'incomplete',
      title: '30-Day Residence Threshold May Not Be Met Yet',
      detail:
        'Under the Special Marriage Act, 1954 (Sections 5 & 16), the notice must be given to the Marriage Officer of a district meeting the 30-day immediate prior residence rule. Wait until the threshold is met or confirm whether the other party’s residence district qualifies.',
    });
  } else if (isSma && residency.meetsSmaNoticeThreshold === null) {
    cautions.push({
      level: 'incomplete',
      title: 'Verify 30-Day Residence Dates Before Filing',
      detail:
        'Confirm exact residence proof dates (utility bill, rent agreement, employer letter, or voter/passport record) accepted by the Marriage Officer before travelling or paying fees.',
    });
  }

  if (requiresOtherDistrictForwarding) {
    const remoteStates = [];
    if (filingOutsidePartyAState) remoteStates.push(partyAState.name);
    if (
      filingOutsidePartyBState &&
      partyBState.name !== partyAState.name
    ) {
      remoteStates.push(partyBState.name);
    }
    cautions.push({
      level: 'aging',
      title: `Inter-District Notice Forwarding Alert (${remoteStates.join(' & ')})`,
      detail:
        'Under SMA Section 6(3), where either party is not permanently residing in the filing district, a copy of the notice is transmitted to the Marriage Officer of the permanent-residence district. Ask for the dispatch reference number and verify current notice-privacy procedures directly.',
    });
  }

  if (safetyConcern) {
    cautions.push({
      level: 'unavailable',
      title: 'Safety & Confidentiality Priority Activated',
      detail:
        'If notice transmission or local publication creates a risk of family pressure, coercion, or violence, do NOT enter personal details in browser notes. Consider consulting NALSA/SLSA/DLSA (15100), Women Helpline (181), Emergency (112), or legal counsel about protection petitions and statutory confidentiality options before giving notice.',
    });
  }

  const tierBreakdown = [
    {
      tier: 'central',
      heading: 'Central Statutory Framework',
      authority: procedure.statutoryBasis,
      detail: procedure.summary,
    },
    {
      tier: 'state',
      heading: `State / UT Layer (${filingState.name})`,
      authority: filingState.portalName,
      detail: filingState.stateRuleName,
    },
    {
      tier: 'district',
      heading: 'District Officer / Registrar',
      authority: isSma
        ? `District Marriage Officer (SDM / Sub-Registrar / ADM), ${filingState.name}`
        : filingState.primaryAuthority,
      detail: isInterState
        ? filingState.interStateNote
        : filingState.localOverrideNote,
    },
    {
      tier: 'local_body',
      heading: localBodyGuidance.tierLabel,
      authority: localBodyGuidance.officeName,
      detail: localBodyGuidance.note,
    },
  ];

  return {
    ruleVersion: CATALOG_RULE_VERSION,
    referenceDate: isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE,
    partyAState,
    partyBState,
    filingState,
    localBodyOption,
    procedure,
    residency,
    safetyConcern: Boolean(safetyConcern),
    isInterState,
    partiesInDifferentStates,
    requiresOtherDistrictForwarding,
    tierBreakdown,
    localBodyGuidance,
    relevantSources,
    cautions,
    documents: getDocumentsForPlan({ procedureId: procedure.id, isInterState }),
    stages: getProcessStages(procedure.id),
    offlineFallback: filingState.offlineFallback,
    needsCautionBanner: cautions.length > 0,
  };
}

export function getDocumentsForPlan({ procedureId = 'sma_chapter_2', isInterState = false } = {}) {
  return DOCUMENT_CHECKLIST.filter((doc) => {
    if (!doc.procedures.includes(procedureId)) return false;
    if (doc.interStateOnly && !isInterState) return false;
    return true;
  });
}

export function getProcessStages(procedureId = 'sma_chapter_2') {
  return PROCESS_STAGES.filter((stage) => stage.procedures.includes(procedureId));
}

export function createSanitizedTrackerEntry(raw, referenceDate = DEFAULT_REFERENCE_DATE) {
  return sanitizeTrackerEntry(raw, referenceDate);
}

export function buildCorrectionReportDraft(raw, referenceDate = DEFAULT_REFERENCE_DATE) {
  const sanitized = sanitizeCorrectionDraftInput(raw);
  const createdAt = isValidIsoDate(referenceDate)
    ? referenceDate
    : DEFAULT_REFERENCE_DATE;

  return {
    draftId: `CORR-DRAFT-${createdAt.replace(/-/g, '')}-${Math.floor(Math.random() * 900 + 100)}`,
    createdAt,
    ...sanitized,
    transmitted: false,
    isLocalDraftOnly: true,
    note:
      'Local draft only — NOT sent to any server. Copy and submit via the repository issue tracker or official portal feedback channel after verifying no personal data remains.',
  };
}

export function exportTrackerAsJson(entries = []) {
  const safeEntries = entries.map((entry) => ({
    maskedRef: entry.maskedRef,
    label: entry.label,
    procedureId: entry.procedureId,
    filingStateCode: entry.filingStateCode,
    isInterState: Boolean(entry.isInterState),
    status: entry.status,
    targetDate: entry.targetDate || '',
    updatedAt: entry.updatedAt || '',
    notes: entry.notes || '',
    isIllustrativeSample: Boolean(entry.isIllustrativeSample),
    officiallyConfirmed: false,
    transmitted: false,
  }));

  return JSON.stringify(
    {
      exportedBy: 'Civic Help Setu — Inter-State & Special Marriage Procedures (#6929)',
      disclaimer:
        'Information and navigation aid only. Not an official government record or submission.',
      ruleVersion: CATALOG_RULE_VERSION,
      recordCount: safeEntries.length,
      entries: safeEntries,
    },
    null,
    2,
  );
}

export function exportTrackerAsText(entries = [], plan = null) {
  const lines = [
    'Civic Help Setu — Marriage Registration Preparation Summary (#6929)',
    'DISCLAIMER: Information/navigation aid only — NOT a government filing or legal determination.',
    `Rule version: ${CATALOG_RULE_VERSION}`,
  ];

  if (plan) {
    lines.push(
      `Procedure: ${plan.procedure.shortLabel}`,
      `Filing State: ${plan.filingState.name}`,
      `Cross-state: ${plan.isInterState ? 'Yes' : 'No'}`,
      `Office Layer: ${plan.localBodyGuidance.officeName}`,
      `Offline Fallback: ${plan.offlineFallback}`,
    );
  }

  lines.push('', `Local Tracker Entries (${entries.length}):`);

  if (entries.length === 0) {
    lines.push('  (No entries saved locally.)');
  } else {
    for (const entry of entries) {
      const origin = entry.isIllustrativeSample
        ? 'ILLUSTRATIVE SAMPLE'
        : 'USER ENTERED · UNCONFIRMED';
      lines.push(
        `- [${entry.maskedRef}] ${entry.label} | Status: ${entry.status} | ${origin}`,
      );
      if (entry.targetDate) lines.push(`  Target date: ${entry.targetDate}`);
      if (entry.notes) lines.push(`  Note: ${entry.notes}`);
    }
  }

  return lines.join('\n');
}

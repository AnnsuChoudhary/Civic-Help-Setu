import {
  CORRIDOR_TYPES,
  EMERGENCY_CHANNELS,
  GUIDE_META,
  ISSUE_TYPES,
  JURISDICTION_PROFILES,
  OFFICIAL_SOURCES,
  SAFE_CHECKLIST_ITEMS,
} from './catalog.js';
import {
  detectSensitiveSignals,
  escapeCsvCell,
  redactDraftObject,
  redactGuideText,
  safeOfficialLink,
} from './privacy.js';
import {
  DEFAULT_REFERENCE_DATE,
  FRESHNESS_MAX_AGE_DAYS,
  isValidIsoDate,
  validateCorrectionReport,
  validateSourceRecord,
} from './schema.js';

const MS_PER_DAY = 86_400_000;

export const STATUS_BADGE_MAP = Object.freeze({
  verified: '[VERIFIED]',
  outdated: '[OUTDATED]',
  conflicting: '[CONFLICT]',
  incomplete: '[INCOMPLETE]',
  unavailable: '[UNAVAILABLE]',
  unverified: '[UNVERIFIED]',
});

export function daysBetweenIso(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  const start = Date.parse(`${fromIso}T00:00:00Z`);
  const end = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((end - start) / MS_PER_DAY);
}

export function evaluateSourceStatus(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const schemaCheck = validateSourceRecord(source);
  const warnings = [];
  if (!schemaCheck.valid) {
    warnings.push(...schemaCheck.errors);
  }

  const safeUrl = safeOfficialLink(source?.sourceUrl);
  if (!safeUrl) {
    warnings.push('Official HTTPS .gov.in / .nic.in link is missing or blocked.');
  }

  const ageDays = daysBetweenIso(source?.lastVerifiedAt, referenceDate);
  const isStale = ageDays !== null && ageDays > FRESHNESS_MAX_AGE_DAYS;
  const isFutureDate = ageDays !== null && ageDays < 0;
  const isDemo = source?.dataKind === 'illustrative_demo';

  let state = source?.freshnessState || 'unverified';
  if (!schemaCheck.valid || !safeUrl) {
    state = 'unverified';
  } else if (state === 'verified' && isStale) {
    state = 'outdated';
    warnings.push(
      `Last verified ${ageDays} days before ${referenceDate} (exceeds ${FRESHNESS_MAX_AGE_DAYS}-day review window).`,
    );
  }

  if (isFutureDate) {
    warnings.push('lastVerifiedAt is later than the current reference date; verify record date.');
  }
  if (state === 'conflicting') {
    warnings.push('Overlapping or conflicting agency guidance exists; confirm ownership in writing.');
  }
  if (state === 'incomplete') {
    warnings.push('Local fees, helplines, or SLA timelines are incomplete here; verify locally.');
  }
  if (state === 'unavailable') {
    warnings.push('Referenced schedule or link is currently unavailable; do not assume values.');
  }
  if (isDemo) {
    warnings.push('Illustrative example record only — not a live government notice or order.');
  }

  return {
    state,
    badgeText: STATUS_BADGE_MAP[state] || '[UNVERIFIED]',
    safeUrl,
    ageDays,
    isStale,
    isDemo,
    validSchema: schemaCheck.valid,
    warnings,
  };
}

export function getSourceHealthSummary(
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  const counts = {
    total: 0,
    verified: 0,
    outdated: 0,
    conflicting: 0,
    incomplete: 0,
    unavailable: 0,
    unverified: 0,
    illustrative: 0,
  };
  for (const source of sources) {
    const status = evaluateSourceStatus(source, referenceDate);
    counts.total += 1;
    if (status.state in counts) counts[status.state] += 1;
    if (status.isDemo) counts.illustrative += 1;
  }
  return counts;
}

export function filterSources(
  sources = OFFICIAL_SOURCES,
  {
    query = '',
    stateFilter = 'all',
    tierFilter = 'all',
    includeDemo = true,
    referenceDate = DEFAULT_REFERENCE_DATE,
  } = {},
) {
  const needle = String(query || '').trim().toLowerCase();
  return sources
    .map((source) => ({
      ...source,
      evaluated: evaluateSourceStatus(source, referenceDate),
    }))
    .filter((item) => {
      if (!includeDemo && item.evaluated.isDemo) return false;
      if (stateFilter !== 'all' && item.evaluated.state !== stateFilter) return false;
      if (tierFilter !== 'all' && item.tier !== tierFilter) return false;
      if (!needle) return true;
      const haystack = [
        item.title,
        item.authority,
        item.geography,
        item.ruleVersion,
        item.covers,
        item.evaluated.badgeText,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
}

function getSourceById(id) {
  return OFFICIAL_SOURCES.find((src) => src.id === id) || null;
}

export function resolveFloodingPlan({
  stateId = 'IN',
  issueType = 'blocked_drain',
  corridorType = 'municipal_ward',
  activeTriggers = [],
  waterDepth = 'ankle',
  electricalHazard = 'no',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const jurisdiction =
    JURISDICTION_PROFILES.find((item) => item.id === stateId) ||
    JURISDICTION_PROFILES.find((item) => item.id === 'OTHER');
  const issue = ISSUE_TYPES.find((item) => item.id === issueType) || ISSUE_TYPES[0];
  const corridor = CORRIDOR_TYPES.find((item) => item.id === corridorType) || CORRIDOR_TYPES[0];

  const cleanTriggers = Array.isArray(activeTriggers)
    ? activeTriggers.filter((t) => typeof t === 'string' && t.trim())
    : [];

  const emergencyReasons = [];
  if (cleanTriggers.length > 0) {
    emergencyReasons.push('One or more immediate life-safety triggers were selected.');
  }
  if (issue.id === 'electrical_hazard') {
    emergencyReasons.push('Unsafe electrical infrastructure near water poses electrocution risk.');
  }
  if (electricalHazard === 'yes') {
    emergencyReasons.push('Active electrical hazard observed near standing water.');
  }
  if (waterDepth === 'knee_plus' && corridor.id === 'national_highway') {
    emergencyReasons.push('Knee-deep or deeper flooding on a National Highway poses severe traffic/rescue risk.');
  }

  const isEmergency = emergencyReasons.length > 0;
  const precautionaryElectricalWarning =
    !isEmergency &&
    electricalHazard === 'unsure' &&
    waterDepth !== 'none' &&
    waterDepth !== 'unknown';

  const sourceIds = new Set(jurisdiction.primarySourceIds || []);
  sourceIds.add('src-ndma-urban-flooding');
  sourceIds.add('src-ndma-sachet');
  if (issue.id === 'electrical_hazard' || corridor.id === 'electricity_discom' || electricalHazard === 'yes') {
    sourceIds.add('src-cea-safety-2023');
    sourceIds.add('src-powermin-rights');
  }
  if (corridor.id === 'national_highway') {
    sourceIds.add('src-nhai');
    sourceIds.add('src-cpgrams');
  }
  if (issue.id === 'blocked_drain' || issue.id === 'recurring_waterlogging' || corridor.id === 'municipal_ward') {
    sourceIds.add('src-mohua-cpheeo');
  }

  const sources = [...sourceIds]
    .map((id) => getSourceById(id))
    .filter(Boolean)
    .map((src) => ({ ...src, evaluated: evaluateSourceStatus(src, referenceDate) }));

  const coordinationSteps = [];
  if (corridor.id === 'unsure_jurisdiction') {
    coordinationSteps.push({
      role: 'Step 1 — Confirm Ownership (Do not guess)',
      agency: 'District Disaster Control Room (1077) or Municipal Central Control Room',
      action:
        'Describe the public junction/landmark and ask which agency owns the road carriageway and the drain separately.',
    });
  } else {
    coordinationSteps.push({
      role: 'Primary Agency',
      agency: corridor.id === 'municipal_ward' ? issue.primaryRole : corridor.ownerSummary,
      action:
        corridor.id === 'electricity_discom' || issue.id === 'electrical_hazard'
          ? 'Request immediate safety isolation/inspection first (112 if live danger, then DISCOM fault desk). Save your real docket offline.'
          : 'File the initial civic complaint describing drain/road conditions and safe landmark.',
    });
  }

  if (issue.id === 'multi_agency_overlap') {
    coordinationSteps.push({
      role: 'Co-Responsible Drain / Outfall Wing',
      agency: 'ULB Stormwater Drainage Division',
      action: 'Log drain blockage / pumping need in parallel so road and drain teams do not shift blame.',
    });
    coordinationSteps.push({
      role: 'Co-Responsible Road / Traffic Agency',
      agency:
        corridor.id === 'national_highway'
          ? 'NHAI (1033) + Traffic Police'
          : 'State PWD / ULB Engineering + Traffic Police',
      action: 'Report carriageway ponding, underpass risk, or needed barricades/diversions.',
    });
    coordinationSteps.push({
      role: 'Electrical Safety Check (if poles/boxes near water)',
      agency: 'Local DISCOM Fault Desk (often 1912) / Municipal Streetlight Wing',
      action: 'Report submerged pillars, exposed wires, or sparking poles separately.',
    });
  } else if (issue.id === 'road_flooding') {
    coordinationSteps.push({
      role: 'Secondary Coordinating Agency',
      agency: 'Stormwater Drain Wing & Local Traffic Police',
      action: 'Report blocked roadside catchpits and unsafe traffic/underpass depth separately.',
    });
  } else if (issue.id === 'recurring_waterlogging') {
    coordinationSteps.push({
      role: 'Systemic / Repeat Escalation Partner',
      agency: 'DDMA / Zone Chief Engineer (SWD) / Pre-Monsoon Desilting Cell',
      action: 'Attach a dated summary of repeat occurrences (without PII) and ask for the desilting/outfall action plan.',
    });
  } else if (issue.id === 'electrical_hazard') {
    coordinationSteps.push({
      role: 'Secondary Oversight (Unresolved Hazard)',
      agency: 'State Electrical Inspector (Section 162, Electricity Act 2003)',
      action: 'If unsafe wiring or exposed boxes persist after routine reporting, escalate to the State Electrical Inspectorate.',
    });
  } else {
    coordinationSteps.push({
      role: 'Secondary Coordinating Agency',
      agency: issue.secondaryRole,
      action: 'Escalate if debris originates from adjoining road works, solid waste dumping, or a boundary drain.',
    });
  }

  const hasConflict =
    Boolean(jurisdiction.conflictNote) ||
    sources.some((src) => src.evaluated.state === 'conflicting');
  const hasOutdated = sources.some((src) => src.evaluated.state === 'outdated');
  const hasIncomplete =
    jurisdiction.statusOverride === 'incomplete' ||
    sources.some((src) => src.evaluated.state === 'incomplete');

  const checklistItems = SAFE_CHECKLIST_ITEMS.filter((item) => item.issues.includes(issue.id));

  const applicableEmergencyChannels = EMERGENCY_CHANNELS.filter((channel) => {
    if (channel.id === 'nhai-1033') {
      return corridor.id === 'national_highway' || issue.id === 'multi_agency_overlap';
    }
    if (channel.id === 'discom-1912') {
      return (
        issue.id === 'electrical_hazard' ||
        electricalHazard === 'yes' ||
        corridor.id === 'electricity_discom' ||
        issue.id === 'multi_agency_overlap'
      );
    }
    return true;
  });

  return {
    triage: isEmergency ? 'emergency' : 'routine',
    triageBadge: isEmergency ? '[EMERGENCY]' : '[ROUTINE]',
    emergencyReasons,
    precautionaryElectricalWarning,
    jurisdiction,
    issue,
    corridor,
    coordinationSteps,
    emergencyChannels: applicableEmergencyChannels,
    checklistItems,
    sources,
    hasConflict,
    hasOutdated,
    hasIncomplete,
    feeGuidance: GUIDE_META.notVerifiedFeeLabel,
    deadlineGuidance: GUIDE_META.notVerifiedSlaLabel,
    disclaimer:
      'Independent informational routing only — confirm live portal links, ownership boundaries, and helplines before acting.',
  };
}

export function normalizeLocalityKey(value = '') {
  return redactGuideText(String(value || ''), { max: 80, multiline: false })
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectRepeatPatterns(entries = []) {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  const groups = new Map();

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const key = normalizeLocalityKey(entry.localityTag || 'unspecified');
    if (!groups.has(key)) {
      groups.set(key, {
        localityKey: key,
        localityLabel: redactGuideText(entry.localityTag || 'Unspecified locality', {
          max: 80,
          multiline: false,
        }),
        entries: [],
      });
    }
    groups.get(key).entries.push(entry);
  }

  const patterns = [];
  for (const group of groups.values()) {
    const sorted = [...group.entries].sort((a, b) =>
      String(a.incidentDate || '').localeCompare(String(b.incidentDate || '')),
    );
    const firstDate = sorted[0]?.incidentDate || '';
    const lastDate = sorted[sorted.length - 1]?.incidentDate || '';
    const spanDays = daysBetweenIso(firstDate, lastDate);
    const issueSet = new Set(sorted.map((item) => item.issueType));
    const corridorSet = new Set(sorted.map((item) => item.corridorType));
    const unresolvedCount = sorted.filter((item) =>
      ['no_response', 'reopened', 'submitted_externally', 'acknowledged'].includes(item.status),
    ).length;
    const hasElectricalFlag = sorted.some(
      (item) => item.issueType === 'electrical_hazard' || item.electricalHazard === 'yes',
    );
    const repeatMarked = sorted.some((item) => Boolean(item.isRepeat));
    const hasDemoEntries = sorted.some((item) => item.dataKind === 'illustrative_demo');
    const isRecurringPattern =
      sorted.length >= 2 || repeatMarked || issueSet.has('recurring_waterlogging');

    if (isRecurringPattern) {
      patterns.push({
        localityKey: group.localityKey,
        localityLabel: group.localityLabel,
        count: sorted.length,
        firstDate,
        lastDate,
        spanDays: spanDays !== null && spanDays >= 0 ? spanDays : null,
        issueTypes: [...issueSet],
        corridorTypes: [...corridorSet],
        isMultiAgency: corridorSet.size > 1 || issueSet.has('multi_agency_overlap'),
        hasElectricalFlag,
        unresolvedCount,
        hasDemoEntries,
        escalationSuggested:
          sorted.length >= 2 || unresolvedCount >= 1 || hasElectricalFlag,
        recommendation: hasElectricalFlag
          ? 'Includes electrical hazard log — prioritize 112 / DISCOM safety desk and State Electrical Inspector if unresolved.'
          : corridorSet.size > 1 || issueSet.has('multi_agency_overlap')
            ? 'Spans multiple agency corridors — send a coordinated chronology to each owning agency and DDMA (1077).'
            : 'Compile the dated repeat log for the Zone Chief Engineer (SWD) / Executive Engineer and request pre-monsoon desilting status.',
      });
    }
  }

  return patterns.sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate));
}

export function buildEscalationPacket({
  entries = [],
  stateId = 'IN',
  localityKey = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const jurisdiction =
    JURISDICTION_PROFILES.find((item) => item.id === stateId) ||
    JURISDICTION_PROFILES.find((item) => item.id === 'OTHER');
  const filtered = localityKey
    ? entries.filter((item) => normalizeLocalityKey(item.localityTag) === localityKey)
    : entries;
  const safeEntries = redactDraftObject(filtered);
  const containsDemo = safeEntries.some((item) => item.dataKind === 'illustrative_demo');

  const lines = [
    'URBAN FLOODING & WATERLOGGING — ESCALATION SUMMARY DRAFT (NOT SENT)',
    `Generated locally on: ${referenceDate}`,
    `Jurisdiction profile: ${jurisdiction.name}`,
    'Independent civic template — Civic Help Setu is NOT a government portal and submits nothing.',
    'Do NOT add personal phone numbers, Aadhaar, house numbers, or others’ PII before sharing publicly.',
  ];

  if (containsDemo) {
    lines.push('NOTE: Contains [ILLUSTRATIVE] sample records — replace with your real observations before external use.');
  }

  lines.push('');
  lines.push(`Logged incidents included: ${safeEntries.length}`);
  if (safeEntries.length === 0) {
    lines.push('No evidence log entries match this selection yet.');
  } else {
    safeEntries.forEach((entry, index) => {
      const demoTag = entry.dataKind === 'illustrative_demo' ? ' [ILLUSTRATIVE]' : '';
      lines.push(
        `${index + 1}. ${entry.incidentDate}${entry.incidentTime ? ` ${entry.incidentTime}` : ''} | ${entry.issueType} | ${entry.corridorType} | Depth: ${entry.waterDepth} | Electrical risk: ${entry.electricalHazard} | Status: ${entry.status}${demoTag}`,
      );
      lines.push(`   Locality: ${entry.localityTag}`);
      if (entry.agencyLabel) lines.push(`   Agency noted: ${entry.agencyLabel}`);
      lines.push(`   Observation: ${entry.summary}`);
    });
  }

  lines.push('');
  lines.push('Requested verification (replace placeholders privately):');
  lines.push('- Confirm the owning agency for carriageway, stormwater drain, and adjoining electrical assets.');
  lines.push('- Share pre-monsoon desilting status or scheduled remediation work where applicable.');
  lines.push('- Add your private official docket/reference number offline when submitting on the agency portal.');
  lines.push('');
  lines.push('Statutory / reference context (verify current orders locally):');
  lines.push('- NDMA Urban Flooding Guidelines (https://ndma.gov.in/)');
  lines.push('- MoHUA CPHEEO Storm Water Drainage Manual 2019 (https://mohua.gov.in/)');
  lines.push('- CEA Safety Regulations 2023 (https://cea.nic.in/)');
  lines.push('- CPGRAMS for central/routed non-emergency escalation (https://pgportal.gov.in/)');
  lines.push('No resolution timeline, pumping action, or compensation outcome is guaranteed.');

  return lines.join('\n');
}

export function buildRedactedSummaryText(plan, referenceDate = DEFAULT_REFERENCE_DATE) {
  const safePlan = redactDraftObject({
    triageBadge: plan.triageBadge,
    jurisdictionName: plan.jurisdiction.name,
    issueLabel: plan.issue.label,
    corridorLabel: plan.corridor.label,
    emergencyReasons: plan.emergencyReasons,
    coordinationSteps: plan.coordinationSteps,
    feeGuidance: plan.feeGuidance,
    deadlineGuidance: plan.deadlineGuidance,
  });

  const lines = [
    'URBAN FLOODING & WATERLOGGING — ROUTING SUMMARY (REDACTED)',
    `Reference Date: ${referenceDate}`,
    'Independent civic guide — NOT a government portal. Nothing was submitted.',
    '',
    `Triage: ${safePlan.triageBadge}`,
    `Jurisdiction: ${safePlan.jurisdictionName}`,
    `Issue: ${safePlan.issueLabel}`,
    `Corridor / Asset Type: ${safePlan.corridorLabel}`,
  ];

  if (safePlan.emergencyReasons.length > 0) {
    lines.push('', 'Emergency Triggers:');
    safePlan.emergencyReasons.forEach((reason) => lines.push(`- ${reason}`));
    lines.push('Immediate Numbers: 112 (ERSS), 1077 (District Control Room), 1070 (State Control Room), local DISCOM line (often 1912).');
  }

  lines.push('', 'Coordinated Agency Steps:');
  safePlan.coordinationSteps.forEach((step) => {
    lines.push(`- ${step.role}: ${step.agency} — ${step.action}`);
  });

  lines.push('', 'Fees & Deadlines:');
  lines.push(`- ${safePlan.feeGuidance}`);
  lines.push(`- ${safePlan.deadlineGuidance}`);

  return lines.join('\n');
}

export function buildRedactedExportJson(plan, entries = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const payload = {
    guide: GUIDE_META.id,
    issueNumber: GUIDE_META.issueNumber,
    exportedAt: referenceDate,
    independentResource: true,
    notGovernmentPortal: true,
    triage: plan.triage,
    jurisdictionId: plan.jurisdiction.id,
    jurisdictionName: plan.jurisdiction.name,
    issueType: plan.issue.id,
    corridorType: plan.corridor.id,
    coordinationSteps: plan.coordinationSteps,
    sources: plan.sources.map((src) => ({
      id: src.id,
      title: src.title,
      authority: src.authority,
      url: src.evaluated.safeUrl,
      lastVerifiedAt: src.lastVerifiedAt,
      freshnessState: src.evaluated.state,
      dataKind: src.dataKind,
    })),
    evidenceLog: entries.map((entry) => ({
      id: entry.id,
      dataKind: entry.dataKind || 'user_local_draft',
      incidentDate: entry.incidentDate,
      incidentTime: entry.incidentTime || '',
      issueType: entry.issueType,
      corridorType: entry.corridorType,
      waterDepth: entry.waterDepth,
      electricalHazard: entry.electricalHazard,
      localityTag: entry.localityTag,
      agencyLabel: entry.agencyLabel || '',
      status: entry.status,
      isRepeat: Boolean(entry.isRepeat),
      summary: entry.summary,
    })),
  };
  return JSON.stringify(redactDraftObject(payload), null, 2);
}

export function buildEvidenceLogCsv(entries = []) {
  const headers = [
    'Local ID',
    'Data Kind',
    'Incident Date',
    'Time',
    'Issue Type',
    'Corridor Type',
    'Water Depth',
    'Electrical Hazard',
    'Locality Tag',
    'Agency Label',
    'Status',
    'Repeat',
    'Summary',
  ];
  const rows = [headers.map((h) => escapeCsvCell(h)).join(',')];
  for (const entry of entries) {
    rows.push(
      [
        entry.id,
        entry.dataKind || 'user_local_draft',
        entry.incidentDate,
        entry.incidentTime || '',
        entry.issueType,
        entry.corridorType,
        entry.waterDepth,
        entry.electricalHazard,
        entry.localityTag,
        entry.agencyLabel || '',
        entry.status,
        entry.isRepeat ? 'yes' : 'no',
        entry.summary,
      ]
        .map((cell) => escapeCsvCell(cell))
        .join(','),
    );
  }
  return rows.join('\n');
}

export function buildCorrectionDraft(input = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateCorrectionReport(input);
  if (!validation.valid) {
    return {
      ok: false,
      errors: validation.errors,
      fieldErrors: validation.fieldErrors,
      blockedCategories: [],
      draftJson: '',
    };
  }

  const combined = `${input.geography || ''} ${input.summary || ''} ${input.officialUrl || ''}`;
  const blockedCategories = detectSensitiveSignals(combined);
  if (blockedCategories.length > 0) {
    return {
      ok: false,
      errors: [
        `Personal or sensitive details detected (${blockedCategories.join(', ')}). Remove them before generating a correction draft.`,
      ],
      fieldErrors: {
        summary: 'Remove personal identifiers, complaint IDs, coordinates, or secrets before generating this draft.',
      },
      blockedCategories,
      draftJson: '',
    };
  }

  const draftObj = redactDraftObject({
    guide: GUIDE_META.id,
    issueNumber: GUIDE_META.issueNumber,
    createdAt: referenceDate,
    sent: false,
    issueType: input.issueType,
    geography: input.geography,
    officialUrl: input.officialUrl ? safeOfficialLink(input.officialUrl) : '',
    summary: input.summary,
  });

  return {
    ok: true,
    errors: [],
    fieldErrors: {},
    blockedCategories: [],
    draftJson: JSON.stringify(draftObj, null, 2),
  };
}

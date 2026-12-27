/**
 * Pure domain logic for the District Emergency Shelter Accessibility,
 * Pet Policy and Essential Facility Status Directory (#6486).
 *
 * No DOM calls, no network fetches, no mock "live submission" claims.
 */

import {
  DEPARTMENTS,
  DIRECTORY_META,
  OFFICIAL_SOURCES,
  PET_POLICY_LABELS,
  RECORD_STATUS_META,
  STATE_PROFILES,
} from './catalog.js';
import { maskReferenceId, redactUserText, safeOfficialUrl } from './privacy.js';
import { isValidIsoDate } from './schema.js';

const MS_PER_DAY = 86400000;

function parseUtcDate(isoDate) {
  if (!isValidIsoDate(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Deterministic non-cryptographic checksum (FNV-1a 32-bit hex) for local draft integrity.
 */
export function fnv1aChecksum(text = '') {
  let hash = 0x811c9dc5;
  const str = String(text);
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Evaluates freshness of an ISO date string relative to `referenceDate`.
 */
export function evaluateFreshness(
  isoDate,
  {
    referenceDate = DIRECTORY_META.referenceDate,
    agingAfterDays = DIRECTORY_META.facilityAgingAfterDays,
    staleAfterDays = DIRECTORY_META.facilityStaleAfterDays,
  } = {},
) {
  const refMs = parseUtcDate(referenceDate);
  const dateMs = parseUtcDate(isoDate);

  if (refMs === null || dateMs === null) {
    return {
      state: 'unknown',
      ageDays: null,
      label: 'Date unavailable — verify locally',
      lastVerifiedAt: '',
    };
  }

  const ageDays = Math.max(0, Math.round((refMs - dateMs) / MS_PER_DAY));
  if (ageDays > staleAfterDays) {
    return {
      state: 'stale',
      ageDays,
      label: `Stale (${ageDays}d ago — older than ${staleAfterDays}d window)`,
      lastVerifiedAt: isoDate,
    };
  }
  if (ageDays > agingAfterDays) {
    return {
      state: 'aging',
      ageDays,
      label: `Aging (${ageDays}d ago — re-check before travel)`,
      lastVerifiedAt: isoDate,
    };
  }
  return {
    state: 'fresh',
    ageDays,
    label: ageDays === 0 ? 'Verified today' : `Fresh (${ageDays}d ago)`,
    lastVerifiedAt: isoDate,
  };
}

/**
 * Computes combined freshness for a shelter record, including whether any linked
 * official source reference is stale beyond its SLA.
 */
export function getShelterFreshness(
  shelter,
  {
    sources = OFFICIAL_SOURCES,
    referenceDate = DIRECTORY_META.referenceDate,
  } = {},
) {
  const facilityFreshness = evaluateFreshness(shelter?.lastVerifiedAt, {
    referenceDate,
    agingAfterDays: DIRECTORY_META.facilityAgingAfterDays,
    staleAfterDays: DIRECTORY_META.facilityStaleAfterDays,
  });

  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const staleSourceTitles = [];

  for (const sid of shelter?.sourceIds || []) {
    const source = sourceMap.get(sid);
    if (!source) continue;
    const sf = evaluateFreshness(source.lastVerifiedAt, {
      referenceDate,
      agingAfterDays: Math.floor((source.freshnessSlaDays || DIRECTORY_META.policyStaleAfterDays) / 2),
      staleAfterDays: source.freshnessSlaDays || DIRECTORY_META.policyStaleAfterDays,
    });
    if (sf.state === 'stale' || sf.state === 'unknown') {
      staleSourceTitles.push(source.title);
    }
  }

  return {
    ...facilityFreshness,
    staleSourceCount: staleSourceTitles.length,
    staleSourceTitles,
    needsAttention:
      facilityFreshness.state === 'stale' ||
      facilityFreshness.state === 'unknown' ||
      staleSourceTitles.length > 0 ||
      ['conflicting', 'incomplete', 'unavailable', 'superseded'].includes(shelter?.status),
  };
}

/**
 * Filters shelters by search text, jurisdiction, department, essential facilities,
 * pet policy, status, and freshness.
 */
export function filterShelters(
  shelters = [],
  filters = {},
  { sources = OFFICIAL_SOURCES, referenceDate = DIRECTORY_META.referenceDate } = {},
) {
  const query = String(filters.query || '').trim().toLowerCase();
  const stateId = filters.stateId || 'all';
  const districtId = filters.districtId || 'all';
  const departmentId = filters.departmentId || 'all';
  const status = filters.status || 'all';
  const petFilter = filters.petFilter || 'all';
  const freshnessFilter = filters.freshness || 'all';
  const requireRamp = Boolean(filters.requireRamp);
  const requireAccessibleToilet = Boolean(filters.requireAccessibleToilet);
  const requireTestedWater = Boolean(filters.requireTestedWater);
  const requireMedical = Boolean(filters.requireMedical);
  const requireMenstrualHygiene = Boolean(filters.requireMenstrualHygiene);
  const hideSuperseded = Boolean(filters.hideSuperseded);

  return shelters.filter((sh) => {
    if (hideSuperseded && sh.status === 'superseded') return false;
    if (stateId !== 'all' && sh.stateId !== stateId) return false;
    if (districtId !== 'all' && sh.districtId !== districtId) return false;
    if (
      departmentId !== 'all' &&
      sh.departmentId !== departmentId &&
      !(sh.secondaryDepartmentIds || []).includes(departmentId)
    ) {
      return false;
    }
    if (status !== 'all' && sh.status !== status) return false;

    if (petFilter === 'pets_allowed') {
      if (!['pets_allowed_kennel_zone', 'pets_allowed_separated'].includes(sh.petPolicy?.policy)) {
        return false;
      }
    } else if (petFilter === 'service_animals') {
      if (sh.petPolicy?.serviceAnimalsPermittedInside !== 'yes') return false;
    } else if (petFilter !== 'all' && sh.petPolicy?.policy !== petFilter) {
      return false;
    }

    if (requireRamp && sh.accessibility?.stepFreeRamp !== 'yes') return false;
    if (requireAccessibleToilet && sh.accessibility?.accessibleToilet !== 'yes') return false;
    if (requireTestedWater && sh.drinkingWater?.dailyTested !== 'yes') return false;
    if (requireMedical && sh.medicalSupport?.firstAidStation !== 'yes') return false;
    if (requireMenstrualHygiene && sh.sanitation?.menstrualHygieneSupply !== 'available') return false;

    if (freshnessFilter !== 'all') {
      const f = getShelterFreshness(sh, { sources, referenceDate });
      if (freshnessFilter === 'needs_attention' && !f.needsAttention) return false;
      if (freshnessFilter === 'fresh' && f.state !== 'fresh') return false;
      if (freshnessFilter === 'stale' && f.state !== 'stale' && f.state !== 'unknown') return false;
    }

    if (query) {
      const haystack = [
        sh.name,
        sh.wardLabel,
        sh.shelterType,
        sh.stateId,
        sh.districtId,
        sh.accessibility?.notes,
        sh.sanitation?.notes,
        sh.drinkingWater?.sourceType,
        sh.medicalSupport?.notes,
        sh.petPolicy?.dedicatedZone,
        PET_POLICY_LABELS[sh.petPolicy?.policy] || '',
        sh.conflictSummary,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Deterministic sorting for shelter listings.
 */
export function sortShelters(
  shelters = [],
  sortBy = 'status_priority',
  { sources = OFFICIAL_SOURCES, referenceDate = DIRECTORY_META.referenceDate } = {},
) {
  const rank = {
    verified: 1,
    conflicting: 2,
    incomplete: 3,
    stale: 4,
    unavailable: 5,
    superseded: 6,
  };
  const copy = [...shelters];
  copy.sort((a, b) => {
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'freshness') {
      const fa = getShelterFreshness(a, { sources, referenceDate });
      const fb = getShelterFreshness(b, { sources, referenceDate });
      const aa = fa.ageDays ?? 99999;
      const bb = fb.ageDays ?? 99999;
      return aa - bb || a.name.localeCompare(b.name);
    }
    if (sortBy === 'capacity_desc') {
      return (b.publishedCapacity ?? -1) - (a.publishedCapacity ?? -1) || a.name.localeCompare(b.name);
    }
    const ra = rank[a.status] ?? 9;
    const rb = rank[b.status] ?? 9;
    return ra - rb || a.name.localeCompare(b.name);
  });
  return copy;
}

/**
 * Resolves the responsible state/district/department authority and official links.
 */
export function resolveAuthority({
  stateId = 'odisha',
  districtId = '',
  departmentId = 'sdma-ddma',
  states = STATE_PROFILES,
  departments = DEPARTMENTS,
  sources = OFFICIAL_SOURCES,
} = {}) {
  const state = states.find((s) => s.id === stateId) || states[0];
  const district =
    state.districts.find((d) => d.id === districtId) || state.districts[0];
  const department =
    departments.find((d) => d.id === departmentId) || departments[0];

  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const relatedSourceIds = new Set([
    state.portalSourceId,
    state.contactSourceId,
    'sachet-ndma',
    'ndma-main',
    'cpgrams-main',
  ]);
  if (department.id === 'accessibility-welfare') relatedSourceIds.add('depwd-accessibility');
  if (department.id === 'animal-welfare') {
    relatedSourceIds.add('awbi-main');
    relatedSourceIds.add('dahd-main');
  }

  const officialLinks = [...relatedSourceIds]
    .map((id) => sourceMap.get(id))
    .filter(Boolean);

  return {
    state,
    district,
    department,
    officialLinks,
  };
}

/**
 * Generates plain-language gap and readiness highlights without claiming certification.
 */
export function buildFacilitySummary(shelter) {
  const confirmed = [];
  const gaps = [];

  if (shelter.accessibility?.stepFreeRamp === 'yes') confirmed.push('Step-free ramp reported');
  else gaps.push('Step-free ramp not fully confirmed');

  if (shelter.accessibility?.accessibleToilet === 'yes') confirmed.push('Accessible toilet reported');
  else gaps.push('Accessible toilet not confirmed');

  if (shelter.drinkingWater?.dailyTested === 'yes') confirmed.push('Daily potable-water testing reported');
  else gaps.push('Potable-water testing not confirmed');

  if (shelter.medicalSupport?.firstAidStation === 'yes') confirmed.push('First-aid station reported');
  else gaps.push('First-aid station not confirmed');

  if (shelter.sanitation?.menstrualHygieneSupply === 'available') {
    confirmed.push('Menstrual hygiene supplies reported');
  } else {
    gaps.push('Menstrual hygiene supply not published');
  }

  const petPolicy = shelter.petPolicy?.policy || 'unknown';
  if (petPolicy === 'pets_allowed_kennel_zone' || petPolicy === 'pets_allowed_separated') {
    confirmed.push(PET_POLICY_LABELS[petPolicy]);
  } else {
    gaps.push(PET_POLICY_LABELS[petPolicy] || 'Pet policy unconfirmed');
  }

  return {
    confirmed,
    gaps,
    hasGaps: gaps.length > 0,
  };
}

/**
 * Dataset-level audit metrics for transparency banner and automated tests.
 */
export function buildDatasetAudit(
  shelters = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DIRECTORY_META.referenceDate,
) {
  const statusCounts = {
    verified: 0,
    stale: 0,
    conflicting: 0,
    incomplete: 0,
    unavailable: 0,
    superseded: 0,
  };
  let staleSourceCount = 0;

  for (const sh of shelters) {
    if (Object.hasOwn(statusCounts, sh.status)) {
      statusCounts[sh.status] += 1;
    }
  }
  for (const src of sources) {
    const f = evaluateFreshness(src.lastVerifiedAt, {
      referenceDate,
      agingAfterDays: Math.floor((src.freshnessSlaDays || DIRECTORY_META.policyStaleAfterDays) / 2),
      staleAfterDays: src.freshnessSlaDays || DIRECTORY_META.policyStaleAfterDays,
    });
    if (f.state === 'stale' || f.state === 'unknown') staleSourceCount += 1;
  }

  return {
    totalShelters: shelters.length,
    totalSources: sources.length,
    staleSourceCount,
    statusCounts,
    dataKindBreakdown: {
      officialSources: sources.filter((s) => s.dataKind === 'official_reference').length,
      illustrativeShelters: shelters.filter((s) => s.dataKind === 'illustrative_demo').length,
    },
  };
}

/**
 * Builds a privacy-redacted local correction packet for hand-off through official
 * government channels. Explicitly never marks itself as submitted to a government server.
 */
export function buildCorrectionPacket(draft = {}, shelter = null, sources = OFFICIAL_SOURCES) {
  const authority = resolveAuthority({
    stateId: shelter?.stateId || 'odisha',
    districtId: shelter?.districtId || '',
    departmentId: shelter?.departmentId || 'sdma-ddma',
    sources,
  });

  const payload = {
    packetType: 'LOCAL_SHELTER_CORRECTION_DRAFT',
    submissionState: 'NOT_SUBMITTED_LOCAL_ONLY',
    generatedAt: DIRECTORY_META.referenceDate,
    shelterId: shelter?.id || draft.shelterId || '',
    shelterName: shelter?.name || 'Unspecified shelter',
    jurisdiction: `${authority.state.name} / ${authority.district.name}`,
    department: authority.department.shortLabel,
    noticeVersionReviewed: shelter?.noticeVersion || 'unknown',
    submitterRole: redactUserText(draft.submitterRole || '', { max: 60, multiline: false }),
    section: redactUserText(draft.section || '', { max: 60, multiline: false }),
    observedDate: draft.observedDate || DIRECTORY_META.referenceDate,
    referenceIdMasked: maskReferenceId(draft.referenceId || ''),
    currentIssue: redactUserText(draft.currentIssue || '', { max: 1200, multiline: true }),
    proposedCorrection: redactUserText(draft.proposedCorrection || '', { max: 1200, multiline: true }),
    evidenceUrl: safeOfficialUrl(draft.evidenceUrl || ''),
    recommendedOfficialChannels: authority.officialLinks.map((l) => ({
      title: l.title,
      url: safeOfficialUrl(l.url),
    })),
    disclaimer:
      'Prepared locally in browser with automatic PII/reference redaction. Civic Help Setu has NOT submitted or verified this correction.',
  };

  const checksum = fnv1aChecksum(JSON.stringify(payload));
  return {
    ...payload,
    checksum,
  };
}

/**
 * Builds a concise plain-text printable brief for one shelter.
 */
export function buildPrintableShelterBrief(
  shelter,
  sources = OFFICIAL_SOURCES,
  referenceDate = DIRECTORY_META.referenceDate,
) {
  const freshness = getShelterFreshness(shelter, { sources, referenceDate });
  const statusMeta = RECORD_STATUS_META[shelter.status] || RECORD_STATUS_META.incomplete;
  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const lines = [
    `Shelter: ${shelter.name}`,
    `Data Provenance: ${shelter.dataKind === 'official_reference' ? 'Official Reference' : 'Illustrative Sample (Not Live Status)'}`,
    `Status: ${statusMeta.label} (${shelter.noticeVersion || 'v1'})`,
    `Last Verified: ${shelter.lastVerifiedAt || 'Unavailable'} (${freshness.label})`,
    `Ward / Zone: ${shelter.wardLabel}`,
    `Published Capacity: ${shelter.publishedCapacity ?? 'Unavailable'} — ${shelter.capacityDefinition}`,
    `Accessibility: ramp=${shelter.accessibility?.stepFreeRamp}, accessible toilet=${shelter.accessibility?.accessibleToilet}, quiet zone=${shelter.accessibility?.quietSensoryZone}`,
    `Sanitation: toilets=${shelter.sanitation?.totalToilets ?? 'unknown'}, women's units=${shelter.sanitation?.separateWomensUnits ?? 'unknown'}, menstrual kits=${shelter.sanitation?.menstrualHygieneSupply}`,
    `Drinking Water: ${shelter.drinkingWater?.sourceType} (daily tested=${shelter.drinkingWater?.dailyTested})`,
    `Medical Support: first aid=${shelter.medicalSupport?.firstAidStation}, window=${shelter.medicalSupport?.onCallClinicalWindow}`,
    `Pet Policy: ${PET_POLICY_LABELS[shelter.petPolicy?.policy] || 'Unknown'} (${shelter.petPolicy?.dedicatedZone})`,
    'Official Sources:',
    ...(shelter.sourceIds || []).map((id) => {
      const s = sourceMap.get(id);
      return s ? `- ${s.title} (${s.jurisdiction}, verified ${s.lastVerifiedAt}): ${safeOfficialUrl(s.url)}` : `- ${id}`;
    }),
    'Disclaimer: Always confirm active shelter opening and live bed space with your District EOC / SACHET portal.',
  ];
  return lines.join('\n');
}

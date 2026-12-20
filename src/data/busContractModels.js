/**
 * Reusable domain models for Public Bus Service Contract Performance & Missed-Trip Evidence (#3825).
 *
 * Models cover:
 * - Geography (state/UT, city, corridor/zone, ward/stop cluster)
 * - Authority (STU, municipal transport undertaking, SPV, or unverified)
 * - Category (contract obligation categories and missed-trip observation categories)
 * - Status (official record verification statuses, observation lifecycle statuses, HITL review statuses)
 * - Effective Dates & Provenance (URL, publication date, verification date, supersession history)
 *
 * Strict Non-Inference Rule:
 * Missing fields (fees, penalty clauses, compensation entitlements, deadlines, or contract rules)
 * remain `null` and must be surfaced as unavailable/unconfirmed — never invented or inferred.
 */

export const DEFAULT_STALENESS_THRESHOLD_DAYS = 180;

export const GEOGRAPHY_LEVELS = Object.freeze({
  STATE: 'state',
  UNION_TERRITORY: 'union_territory',
  CITY: 'city',
  CORRIDOR: 'corridor',
  WARD: 'ward',
});

export const AUTHORITY_TYPES = Object.freeze({
  STATE_TRANSPORT_UNDERTAKING: 'state_transport_undertaking',
  MUNICIPAL_UNDERTAKING: 'municipal_undertaking',
  CITY_SPV: 'city_spv',
  CONTRACTOR_PPP_OPERATOR: 'contractor_ppp_operator',
  UNVERIFIED: 'unverified',
});

export const RECORD_VERIFICATION_STATUSES = Object.freeze({
  VERIFIED_OFFICIAL: 'verified_official',
  AMENDED_ACTIVE: 'amended_active',
  STALE_REVERIFICATION_NEEDED: 'stale_reverification_needed',
  CONFLICTING_SOURCES: 'conflicting_sources',
  SUPERSEDED: 'superseded',
  INCOMPLETE_RECORD: 'incomplete_record',
  UNVERIFIED: 'unverified',
});

export const OBSERVATION_STATUSES = Object.freeze({
  DRAFT_LOCAL: 'draft_local',
  RECORDED_OBSERVATION: 'recorded_observation',
  DUPLICATE_FLAGGED: 'duplicate_flagged',
  UNDER_HUMAN_REVIEW: 'under_human_review',
  CORROBORATED_CLUSTER: 'corroborated_cluster',
  FORWARDED_TO_AUTHORITY: 'forwarded_to_authority',
  RESOLVED_OR_CLOSED: 'resolved_or_closed',
});

export const REVIEW_QUEUE_STATUSES = Object.freeze({
  PENDING_REVIEW: 'pending_review',
  NEEDS_CLARIFICATION: 'needs_clarification',
  APPROVED_PUBLISHED: 'approved_published',
  REJECTED_UNSUBSTANTIATED: 'rejected_unsubstantiated',
  CONFLICT_RESOLVED: 'conflict_resolved',
});

export const REVIEW_ITEM_TYPES = Object.freeze({
  SOURCE_CORRECTION: 'source_correction',
  SOURCE_CONFLICT: 'source_conflict',
  EXTRACTED_CLAUSE: 'extracted_clause',
  SENSITIVE_SUBMISSION: 'sensitive_submission',
});

export const CONTRACT_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'scheduled_headway',
    label: 'Scheduled Headway & Frequency',
    plainLabel: 'How often buses are scheduled to arrive',
    description: 'Published interval in minutes between consecutive scheduled trips during peak or off-peak bands.',
  }),
  Object.freeze({
    id: 'first_last_trip',
    label: 'First & Last Trip Obligation',
    plainLabel: 'Earliest and latest guaranteed departures',
    description: 'Published first departure and final departure timings for a route corridor.',
  }),
  Object.freeze({
    id: 'accessible_low_floor',
    label: 'Accessible / Low-Floor Allocation',
    plainLabel: 'Step-free and ramp-equipped bus allocation',
    description: 'Published allocation or percentage of accessible low-floor trips where stated in an official notice.',
  }),
  Object.freeze({
    id: 'sla_penalty_clause',
    label: 'Contractual SLA / Penalty Clause',
    plainLabel: 'Operator performance deduction rules',
    description: 'Published Gross Cost Contract (GCC) or service-level performance clauses, strictly when cited from a dated official document.',
  }),
  Object.freeze({
    id: 'route_curtailment_rule',
    label: 'Short-Termination & Diversion Notice Rule',
    plainLabel: 'Rules for cutting a bus route short or changing it',
    description: 'Published notice rules for temporary route curtailment, diversion, or depot rescheduling.',
  }),
]);

export const OBSERVATION_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'missed_scheduled_departure',
    label: 'Missed Scheduled Departure',
    plainLabel: 'Bus did not arrive for its scheduled slot',
    severityWeight: 3,
  }),
  Object.freeze({
    id: 'ghost_trip_no_show',
    label: 'Ghost Trip (Shown on Board/App, Never Arrived)',
    plainLabel: 'Display showed a bus arriving, but no bus came',
    severityWeight: 3,
  }),
  Object.freeze({
    id: 'short_termination',
    label: 'Unannounced Short-Termination',
    plainLabel: 'Bus stopped before reaching the published final stop',
    severityWeight: 2,
  }),
  Object.freeze({
    id: 'headway_bunching_gap',
    label: 'Severe Headway Gap (Double+ Wait)',
    plainLabel: 'Gap was more than twice the published wait time',
    severityWeight: 2,
  }),
  Object.freeze({
    id: 'accessible_bus_omitted',
    label: 'Accessible / Low-Floor Trip Omitted',
    plainLabel: 'Scheduled accessible bus was replaced or skipped',
    severityWeight: 3,
  }),
  Object.freeze({
    id: 'unannounced_route_diversion',
    label: 'Unannounced Route Diversion',
    plainLabel: 'Bus skipped published stops without an official notice',
    severityWeight: 2,
  }),
]);

export const NON_INFERENCE_POLICY = Object.freeze({
  statement:
    'This portal separates dated official transport schedules and contract clauses from preliminary citizen observations. Missing fees, deadlines, penalty rates, compensation entitlements, or legal conclusions are never invented or inferred from incomplete records.',
  noLegalConclusion:
    'Observation summaries document factual wait times and source citations for administrative review. They do not determine legal breach, passenger compensation eligibility, or operator liability.',
});

function cleanOptionalString(val) {
  if (val === null || val === undefined) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Builds a reusable Geography model.
 */
export function createGeographyModel(input = {}) {
  const level = Object.values(GEOGRAPHY_LEVELS).includes(input.level)
    ? input.level
    : GEOGRAPHY_LEVELS.CITY;

  return Object.freeze({
    id: cleanOptionalString(input.id) || 'geo-unlisted',
    level,
    state: cleanOptionalString(input.state) || 'Unknown State/UT',
    city: cleanOptionalString(input.city) || 'Unlisted City',
    zoneOrWard: cleanOptionalString(input.zoneOrWard),
    corridorCode: cleanOptionalString(input.corridorCode),
    label:
      cleanOptionalString(input.label) ||
      [cleanOptionalString(input.city), cleanOptionalString(input.state)].filter(Boolean).join(', ') ||
      'Unlisted Geography',
  });
}

/**
 * Builds a reusable Authority model. Never fabricates portal URLs or grievance timelines.
 */
export function createAuthorityModel(input = {}) {
  const authorityType = Object.values(AUTHORITY_TYPES).includes(input.authorityType)
    ? input.authorityType
    : AUTHORITY_TYPES.UNVERIFIED;

  return Object.freeze({
    id: cleanOptionalString(input.id) || 'auth-unverified',
    name: cleanOptionalString(input.name) || 'Unverified / Unlisted Transport Authority',
    shortCode: cleanOptionalString(input.shortCode) || 'UNVERIFIED',
    jurisdictionId: cleanOptionalString(input.jurisdictionId) || 'geo-unlisted',
    authorityType,
    officialPortalUrl: cleanOptionalString(input.officialPortalUrl),
    grievanceChannel: cleanOptionalString(input.grievanceChannel),
    grievanceResponseDeadline: cleanOptionalString(input.grievanceResponseDeadline),
    lastVerifiedAt: cleanOptionalString(input.lastVerifiedAt),
  });
}

/**
 * Builds a reusable Category model.
 */
export function createCategoryModel(input = {}) {
  return Object.freeze({
    id: cleanOptionalString(input.id) || 'uncategorized',
    domain: input.domain === 'observation' ? 'observation' : 'contract',
    label: cleanOptionalString(input.label) || 'Uncategorized',
    plainLabel: cleanOptionalString(input.plainLabel) || cleanOptionalString(input.label) || 'Uncategorized',
    description: cleanOptionalString(input.description),
  });
}

/**
 * Builds an Effective Dates model retaining publication, effective window, verification, and staleness threshold.
 */
export function createEffectiveDatesModel(input = {}) {
  const threshold = Number(input.stalenessThresholdDays);
  return Object.freeze({
    publishedAt: cleanOptionalString(input.publishedAt),
    effectiveFrom: cleanOptionalString(input.effectiveFrom),
    effectiveTo: cleanOptionalString(input.effectiveTo),
    lastVerifiedAt: cleanOptionalString(input.lastVerifiedAt),
    stalenessThresholdDays:
      Number.isFinite(threshold) && threshold > 0 ? threshold : DEFAULT_STALENESS_THRESHOLD_DAYS,
  });
}

/**
 * Builds a Supersession History entry for amended notices or superseded schedules.
 */
export function createSupersessionEntry(input = {}) {
  return Object.freeze({
    version: cleanOptionalString(input.version) || '1.0',
    documentRef: cleanOptionalString(input.documentRef),
    sourceUrl: cleanOptionalString(input.sourceUrl),
    publishedAt: cleanOptionalString(input.publishedAt),
    verifiedAt: cleanOptionalString(input.verifiedAt),
    effectiveFrom: cleanOptionalString(input.effectiveFrom),
    effectiveTo: cleanOptionalString(input.effectiveTo),
    supersededById: cleanOptionalString(input.supersededById),
    changeSummary: cleanOptionalString(input.changeSummary) || 'Amendment details not specified.',
    amendedFields: Array.isArray(input.amendedFields) ? Object.freeze([...input.amendedFields]) : Object.freeze([]),
  });
}

/**
 * Builds an Official Source Provenance model.
 */
export function createSourceProvenanceModel(input = {}) {
  return Object.freeze({
    title: cleanOptionalString(input.title),
    publisher: cleanOptionalString(input.publisher),
    url: cleanOptionalString(input.url),
    documentRef: cleanOptionalString(input.documentRef),
    publishedAt: cleanOptionalString(input.publishedAt),
    verifiedAt: cleanOptionalString(input.verifiedAt),
    supersessionHistory: Array.isArray(input.supersessionHistory)
      ? Object.freeze(input.supersessionHistory.map((item) => createSupersessionEntry(item)))
      : Object.freeze([]),
  });
}

/**
 * Builds a Bus Service Contract / Schedule record.
 * Unknown or unstated legal/contractual/fee/deadline values remain strictly `null`.
 */
export function createBusServiceContractModel(input = {}) {
  const status = Object.values(RECORD_VERIFICATION_STATUSES).includes(input.status)
    ? input.status
    : RECORD_VERIFICATION_STATUSES.UNVERIFIED;

  return Object.freeze({
    id: cleanOptionalString(input.id) || 'contract-unlisted',
    routeCode: cleanOptionalString(input.routeCode) || 'UNLISTED',
    routeName: cleanOptionalString(input.routeName) || 'Unlisted Route',
    corridorSummary: cleanOptionalString(input.corridorSummary),
    geography: createGeographyModel(input.geography),
    authority: createAuthorityModel(input.authority),
    categoryId: cleanOptionalString(input.categoryId) || 'scheduled_headway',
    status,
    effectiveDates: createEffectiveDatesModel(input.effectiveDates || {
      publishedAt: input.officialSource?.publishedAt,
      lastVerifiedAt: input.officialSource?.verifiedAt,
      effectiveFrom: input.effectiveFrom,
      effectiveTo: input.effectiveTo,
    }),
    officialSource: createSourceProvenanceModel(input.officialSource),
    // Rule fields: strictly null when unverified/absent in source
    publishedHeadwayPeakMins:
      typeof input.publishedHeadwayPeakMins === 'number' ? input.publishedHeadwayPeakMins : null,
    publishedHeadwayOffPeakMins:
      typeof input.publishedHeadwayOffPeakMins === 'number' ? input.publishedHeadwayOffPeakMins : null,
    firstTripTime: cleanOptionalString(input.firstTripTime),
    lastTripTime: cleanOptionalString(input.lastTripTime),
    accessibleTripShareNote: cleanOptionalString(input.accessibleTripShareNote),
    contractModelType: cleanOptionalString(input.contractModelType),
    slaBenchmarkNote: cleanOptionalString(input.slaBenchmarkNote),
    penaltyOrFeeClause: cleanOptionalString(input.penaltyOrFeeClause),
    passengerRedressDeadline: cleanOptionalString(input.passengerRedressDeadline),
    passengerEntitlementNote: cleanOptionalString(input.passengerEntitlementNote),
    conflictNote: cleanOptionalString(input.conflictNote),
    conflictingSources: Array.isArray(input.conflictingSources)
      ? Object.freeze(input.conflictingSources.map((s) => createSourceProvenanceModel(s)))
      : Object.freeze([]),
    isSyntheticFixture: Boolean(input.isSyntheticFixture),
  });
}

/**
 * Checks whether a record has a valid, dated official source (URL + publishedAt + verifiedAt).
 */
export function hasCompleteDatedSource(record) {
  const src = record?.officialSource;
  if (!src) return false;
  if (!src.url || !src.publishedAt || !src.verifiedAt) return false;
  try {
    const parsed = new URL(src.url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Audits a contract/schedule record for missing fields that must NEVER be invented.
 * Returns explicit list of unavailable fields so the UI can display "Not stated in verified source".
 */
export function listUnavailableContractFields(record) {
  if (!record) {
    return [
      'publishedHeadwayPeakMins',
      'firstTripTime',
      'lastTripTime',
      'slaBenchmarkNote',
      'penaltyOrFeeClause',
      'passengerRedressDeadline',
      'passengerEntitlementNote',
    ];
  }
  const fields = [];
  if (record.publishedHeadwayPeakMins === null || record.publishedHeadwayPeakMins === undefined) {
    fields.push('publishedHeadwayPeakMins');
  }
  if (!record.firstTripTime) fields.push('firstTripTime');
  if (!record.lastTripTime) fields.push('lastTripTime');
  if (!record.slaBenchmarkNote) fields.push('slaBenchmarkNote');
  if (!record.penaltyOrFeeClause) fields.push('penaltyOrFeeClause');
  if (!record.passengerRedressDeadline) fields.push('passengerRedressDeadline');
  if (!record.passengerEntitlementNote) fields.push('passengerEntitlementNote');
  return fields;
}

/**
 * Public Evacuation Route Accessibility and Shelter Capacity Audit
 * Issue #3816 | Level 3 Feature
 *
 * Models jurisdiction-aware evacuation routes, shelter capacity data,
 * step-free access audits, community observations, and correction workflow.
 *
 * Authority, geography, service category and effective period are explicit.
 * Official source URLs and publication/effective/verification dates are retained.
 * Official records are distinguished from community-submitted observations.
 * All user reports remain private until explicitly shared and moderated.
 */

// Service categories for evacuation and shelter services
export const EVACUATION_SERVICE_CATEGORIES = Object.freeze([
  'Evacuation Route',
  'Shelter Capacity',
  'Step-Free Access',
  'Accessibility Feature',
  'Community Observation',
]);

// Status labels for audit entries
export const AUDIT_ENTRY_STATUS = Object.freeze({
  ACTIVE: 'active',
  STALE: 'stale',
  CONFLICTING: 'conflicting',
  UNKNOWN: 'unknown',
  UNAVAILABLE: 'unavailable',
});

// Confidence level for observations
export const CONFIDENCE_LEVEL = Object.freeze({
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  UNVERIFIED: 'unverified',
});

// ============================================================
// Evacuation Route Data Model
// ============================================================

/**
 * An evacuation route entry with accessibility audit information.
 * Model authority, geography, service category and effective period explicitly.
 */
export const EVACUATION_ROUTES = [
  // Example routes - in production these would be loaded from official sources
  {
    id: 'route-delhi-north',
    name: 'North Delhi Evacuation Route 1',
    jurisdiction: 'Delhi',
    serviceCategory: 'Evacuation Route',
    // Effective period: publication / effective / verification dates
    effectivePeriod: {
      publishedAt: '2026-06-15T00:00:00.000Z',
      effectiveFrom: '2026-06-15T00:00:00.000Z',
      verifiedAt: '2026-06-15T00:00:00.000Z',
    },
    accessibility: {
      stepFreeAccess: true,
      wheelchairUser: true,
      hearingImpaired: false,
      visuallyImpaired: false,
      tactilePavement: true,
      signageClarity: 'clear',
      surfaceCondition: 'good',
      kerbRamps: ['all'],
      routeLengthKm: 3.2,
      estimatedTravelTimeMin: 12,
    },
    capacity: {
      totalCapacity: 500,
      accessibleCapacity: 120,
    },
    source: {
      title: 'Delhi Disaster Management Authority',
      url: 'https://delhi.gov.in/disaster-management',
      publisher: 'Government of NCT of Delhi',
      edition: '2026-2027',
    },
    // Distinguish official records from community-submitted observations
    isOfficial: true,
    // Community observations (private until explicitly shared)
    communityObservations: [],
    // Audit metadata
    status: AUDIT_ENTRY_STATUS.ACTIVE,
    lastVerified: '2026-06-15T00:00:00.000Z',
    // Audit history / chronology
    auditHistory: [
      {
        id: 'audit-1',
        type: 'official_update',
        byRole: 'operator',
        byRef: 'op-delhi-001',
        at: '2026-06-15T00:00:00.000Z',
        note: 'Initial route audit published.',
      },
    ],
    // Low-bandwidth mode flag
    lowBandwidth: false,
    // Multilingual plain-language summary
    plainLanguage: {
      title: 'North Delhi Evacuation Route 1',
      summary: 'Ramp-accessible route from North Delhi to designated shelter. Step-free throughout. Free entry, no documents required.',
      keyInstructions: [
        'Follow signs to Government Senior School Hall',
        'Route is step-free throughout',
        'Accessible for wheelchairs and mobility aids',
        'Free entry - no documents or fees required',
      ],
    },
    // Glossary terms used in this route's description
    glossaryTerms: ['step-free', 'accessible', 'evacuation', 'shelter'],
  },
  {
    id: 'route-mumbai-flood',
    name: 'Mumbai Flood Evacuation Route A',
    jurisdiction: 'Maharashtra',
    serviceCategory: 'Evacuation Route',
    effectivePeriod: {
      publishedAt: '2026-06-10T00:00:00.000Z',
      effectiveFrom: '2026-06-10T00:00:00.000Z',
      verifiedAt: '2026-06-12T00:00:00.000Z',
    },
    accessibility: {
      stepFreeAccess: true,
      wheelchairUser: true,
      hearingImpaired: true,
      visuallyImpaired: false,
      tactilePavement: true,
      signageClarity: 'good',
      surfaceCondition: 'moderate',
      kerbRamps: ['major-intersections'],
      routeLengthKm: 5.8,
      estimatedTravelTimeMin: 20,
    },
    capacity: {
      totalCapacity: 1200,
      accessibleCapacity: 300,
    },
    source: {
      title: 'BMC Disaster Management',
      url: 'https://mcgm.gov.in/disaster-management',
      publisher: 'Municipal Corporation of Greater Mumbai',
      edition: '2026',
    },
    isOfficial: true,
    communityObservations: [],
    status: AUDIT_ENTRY_STATUS.ACTIVE,
    lastVerified: '2026-06-12T00:00:00.000Z',
    auditHistory: [
      {
        id: 'audit-1',
        type: 'official_update',
        byRole: 'operator',
        byRef: 'op-mumbai-001',
        at: '2026-06-10T00:00:00.000Z',
        note: 'Initial flood route audit published.',
      },
    ],
    lowBandwidth: false,
    plainLanguage: {
      title: 'Mumbai Flood Evacuation Route A',
      summary: 'Ramp-accessible route from Fort to eastern wards. Mostly step-free with tactile paving at crossings. Free shelter entry.',
      keyInstructions: [
        'Follow white route markers to BMC Shelter',
        'Tactile paving at all major crossings',
        'Wheelchair accessible with ramps at junctions',
        'Free entry, no registration required',
      ],
    },
    glossaryTerms: ['step-free', 'tactile paving', 'evacuation', 'shelter'],
  },
  {
    id: 'route-jaipur-heat',
    name: 'Jaipur Heatwave Evacuation Route',
    jurisdiction: 'Rajasthan',
    serviceCategory: 'Evacuation Route',
    effectivePeriod: {
      publishedAt: '2026-05-01T00:00:00.000Z',
      effectiveFrom: '2026-05-01T00:00:00.000Z',
      verifiedAt: '2026-05-01T00:00:00.000Z',
    },
    accessibility: {
      stepFreeAccess: false,
      wheelchairUser: false,
      hearingImpaired: false,
      visuallyImpaired: false,
      tactilePavement: false,
      signageClarity: 'unclear',
      surfaceCondition: 'poor',
      kerbRamps: ['none'],
      routeLengthKm: 2.1,
      estimatedTravelTimeMin: 15,
    },
    capacity: {
      totalCapacity: 500,
      accessibleCapacity: 0,
    },
    source: {
      title: 'Rajasthan SDRF',
      url: 'https://rajasthan.gov.in/sdrf',
      publisher: 'Government of Rajasthan - SDRF',
      edition: '2026',
    },
    isOfficial: true,
    communityObservations: [],
    status: AUDIT_ENTRY_STATUS.STALE,
    lastVerified: '2024-02-10T00:00:00.000Z', // >180 days ago - marked stale
    auditHistory: [
      {
        id: 'audit-1',
        type: 'official_update',
        byRole: 'operator',
        byRef: 'op-jaipur-001',
        at: '2024-02-10T00:00:00.000Z',
        note: 'Initial route audit published.',
      },
      {
        id: 'audit-2',
        type: 'stale_marker',
        byRole: 'system',
        byRef: 'system',
        at: '2026-06-18T00:00:00.000Z',
        note: 'Last verified >180 days ago; route conditions may have changed.',
      },
    ],
    lowBandwidth: true,
    plainLanguage: {
      title: 'Jaipur Heatwave Evacuation Route',
      summary: 'Route may have obstacles. Check for latest updates before use. Contact local authorities for current conditions.',
      keyInstructions: [
        'Verify current route conditions before traveling',
        'Contact local SDRF office for updates',
        'Consider alternative routes if possible',
        'Carry water and sun protection',
      ],
    },
    glossaryTerms: ['evacuation', 'shelter', 'conditions'],
  },
  // Community-submitted observations (isOfficial: false)
  {
    id: 'obs-delhi-diversion',
    name: 'Delhi North Route - Community Noted Obstruction',
    jurisdiction: 'Delhi',
    serviceCategory: 'Community Observation',
    // Observations are NOT official; they are community-submitted
    isOfficial: false,
    effectivePeriod: {
      publishedAt: '2026-06-18T00:00:00.000Z',
      effectiveFrom: '2026-06-18T00:00:00.000Z',
      verifiedAt: null, // Not verified by authority
    },
    accessibility: {
      stepFreeAccess: null, // Unknown - community noted potential obstruction
      wheelchairUser: null,
      hearingImpaired: null,
      visuallyImpaired: null,
      tactilePavement: null,
      signageClarity: 'unclear',
      surfaceCondition: 'unknown',
      kerbRamps: ['unknown'],
      routeLengthKm: null,
      estimatedTravelTimeMin: null,
    },
    capacity: {
      totalCapacity: null,
      accessibleCapacity: null,
    },
    source: {
      title: 'Community Submission',
      url: null, // No official source for community observations
      publisher: 'Community Member',
      edition: null,
    },
    status: AUDIT_ENTRY_STATUS.ACTIVE,
    lastVerified: null,
    communityObservations: [], // This IS a community observation
    auditHistory: [
      {
        id: 'audit-1',
        type: 'community_submission',
        byRole: 'citizen',
        byRef: 'citizen-divya',
        at: '2026-06-18T00:00:00.000Z',
        note: 'Noted possible construction obstruction on main road. Requires verification.',
      },
    ],
    lowBandwidth: true,
    plainLanguage: {
      title: 'Delhi North Route - Possible Obstruction',
      summary: 'Community member noted possible construction blocking part of the route. Verify with official sources before relying on this route.',
      keyInstructions: [
        'Check official route updates before traveling',
        'Look for alternate paths if construction is present',
        'Report any changes to local authorities',
      ],
    },
    glossaryTerms: ['obstruction', 'construction', 'route'],
  },
];

// ============================================================
// Shelter Capacity Audit Data Model
// ============================================================

/**
 * Shelter capacity audit entry with accessibility and verification data.
 */
export const SHELTER_CAPACITY_AUDITS = [
  // Example official audit entries
  {
    id: 'audit-delhi-central',
    shelterId: 'shelter-delhi-central',
    jurisdiction: 'Delhi',
    serviceCategory: 'Shelter Capacity',
    isOfficial: true,
    // Effective period
    effectivePeriod: {
      publishedAt: '2026-06-15T00:00:00.000Z',
      effectiveFrom: '2026-06-15T00:00:00.000Z',
      verifiedAt: '2026-06-15T00:00:00.000Z',
    },
    capacity: {
      totalCapacity: 650,
      accessibleCapacity: 120, // Step-free accessible spaces
      occupancyRate: 40, // 40% occupied
    },
    accessibility: {
      wheelchairAccessible: true,
      hearingImpaired: false,
      visuallyImpaired: false,
      stepFreeEntry: true,
      rampAvailable: true,
      accessibleToilets: true,
      hearingLoop: false,
      visualAids: true,
    },
    source: {
      title: 'Delhi Disaster Management Authority',
      url: 'https://delhi.gov.in/disaster-management',
      publisher: 'Government of NCT of Delhi',
      edition: '2026-2027',
    },
    // Community observations distinguished from official data
    communityObservations: [],
    // Status showing data freshness
    status: 'active',
    lastVerified: '2026-06-15T00:00:00.000Z',
    // Confidence indicator
    confidence: 'high',
    // Audit history / chronology (downloadable)
    auditHistory: [
      {
        id: 'h-1',
        type: 'capacity_audit',
        byRole: 'operator',
        byRef: 'op-delhi-001',
        at: '2026-06-15T10:30:00.000Z',
        notes: 'Initial capacity and accessibility audit. Total 650, accessible 120.',
      },
      {
        id: 'h-2',
        type: 'capacity_update',
        byRole: 'operator',
        byRef: 'op-delhi-001',
        at: '2026-07-01T09:15:00.000Z',
        notes: 'Updated capacity after headcount. Accessible spaces confirmed.',
      },
    ],
    lowBandwidth: false,
    plainLanguage: {
      title: 'District Disaster Management Center',
      summary: 'Shelter open with 650 total capacity. 120 spaces are step-free accessible. Currently 40% occupied. Free entry, no documents required.',
      keyInstructions: [
        'Entry is free - no documents or fees required',
        '120 step-free accessible spaces available',
        'Currently 40% occupied (390 people inside)',
        'Accessible toilets and hearing aids available',
      ],
    },
    glossaryTerms: ['capacity', 'occupancy', 'accessible', 'step-free', 'toilet'],
  },
  {
    id: 'audit-mumbai-flood',
    shelterId: 'shelter-mumbai-flood',
    jurisdiction: 'Maharashtra',
    serviceCategory: 'Shelter Capacity',
    isOfficial: true,
    effectivePeriod: {
      publishedAt: '2026-06-10T00:00:00.000Z',
      effectiveFrom: '2026-06-10T00:00:00.000Z',
      verifiedAt: '2026-06-12T00:00:00.000Z',
    },
    capacity: {
      totalCapacity: 1200,
      accessibleCapacity: 300,
      occupancyRate: 25,
    },
    accessibility: {
      wheelchairAccessible: true,
      hearingImpaired: true,
      visuallyImpaired: false,
      stepFreeEntry: true,
      rampAvailable: true,
      accessibleToilets: true,
      hearingLoop: true,
      visualAids: true,
    },
    source: {
      title: 'BMC Disaster Management',
      url: 'https://mcgm.gov.in/disaster-management',
      publisher: 'Municipal Corporation of Greater Mumbai',
      edition: '2026',
    },
    communityObservations: [],
    status: 'active',
    lastVerified: '2026-06-12T00:00:00.000Z',
    confidence: 'high',
    auditHistory: [
      {
        id: 'h-1',
        type: 'capacity_audit',
        byRole: 'operator',
        byRef: 'op-mumbai-001',
        at: '2026-06-10T14:00:00.000Z',
        notes: 'Initial flood shelter capacity and accessibility audit.',
      },
    ],
    lowBandwidth: false,
    plainLanguage: {
      title: 'BMC Disaster Control Room',
      summary: 'Shelter open with 1200 total capacity. 300 spaces are fully accessible (wheelchair, hearing impaired). 25% occupancy. Free entry, no documents required. Accessible toilets and hearing loop installed.',
      keyInstructions: [
        'Entry is free - no documents or fees required',
        '300 fully accessible spaces including hearing loop',
        'Currently 25% occupied (900 people inside)',
        'Accessible toilets and hearing loop available',
      ],
    },
    glossaryTerms: ['capacity', 'occupancy', 'accessible', 'hearing loop', 'toilet'],
  },
  // Community observation example
  {
    id: 'obs-jaipur-access',
    shelterId: 'shelter-jaipur-heatwave',
    jurisdiction: 'Rajasthan',
    serviceCategory: 'Community Observation',
    isOfficial: false,
    effectivePeriod: {
      publishedAt: '2026-06-18T00:00:00.000Z',
      effectiveFrom: '2026-06-18T00:00:00.000Z',
      verifiedAt: null,
    },
    capacity: {
      totalCapacity: null,
      accessibleCapacity: null,
      occupancyRate: null,
    },
    accessibility: {
      wheelchairAccessible: null,
      hearingImpaired: null,
      visuallyImpaired: null,
      stepFreeEntry: null,
      rampAvailable: null,
      accessibleToilets: null,
      hearingLoop: null,
      visualAids: null,
    },
    source: {
      title: 'Community Submission',
      url: null,
      publisher: 'Community Member',
      edition: null,
    },
    status: 'active',
    lastVerified: null,
    confidence: 'low',
    communityObservations: [], // This IS the observation itself
    auditHistory: [
      {
        id: 'h-1',
        type: 'community_submission',
        byRole: 'citizen',
        byRef: 'citizen-ashok',
        at: '2026-06-18T14:30:00.000Z',
        notes: 'Community member reported shelter may lack wheelchair access. Requires official verification.',
      },
    ],
    lowBandwidth: true,
    plainLanguage: {
      title: 'SDRF Emergency Water & Heatwave Relief Depot',
      summary: 'Community report: wheelchair access not confirmed. Please verify with official sources. Free entry, no documents required.',
      keyInstructions: [
        'Verify accessibility features before relying on this shelter',
        'Contact SDRF office for confirmed access information',
        'Consider alternative shelters if mobility assistance needed',
      ],
    },
    glossaryTerms: ['wheelchair', 'accessibility', 'verification'],
  },
];

// ============================================================
// Glossary for the feature
// ============================================================

/**
 * Glossary of terms used in the Evacuation Route and Shelter Capacity Audit.
 * Helps ensure plain-language consistency across all displays.
 */
export const EVACUATION_GLOSSARY = Object.freeze({
  // Core concepts
  evacuation: 'Moving people away from a danger zone to a safe location',
  shelter: 'A safe place providing temporary protection during an emergency',
  accessibility: 'Designing facilities and routes so people with disabilities can use them',
  stepFree: 'No steps or barriers; level path from public way to entrance',
  wheelchairUser: 'Person who uses a wheelchair for mobility',
  tactilePavement: 'Textured paving that guides people with visual impairments',
  kerbRamp: 'Ramped surface connecting a sidewalk to a road crossing',
  signage: 'Signs that provide direction and information',
  capacity: 'Maximum number of people a shelter can accommodate',
  occupancy: 'Number of people currently using the shelter',
  accessible: 'Designed for use by people with disabilities',
  // Audit-specific
  audit: 'Official assessment of accessibility or capacity',
  observation: 'Community-submitted note about route or shelter conditions',
  official: 'Record from an authoritative government source',
  community: 'Record from a member of the public',
  verification: 'Official confirmation that data is current and accurate',
  stale: 'Data that has not been updated in more than 180 days',
  conflicting: 'Two or more records disagree on the same fact',
  unknown: 'Information is not available or could not be determined',
  unavailable: 'Information cannot be accessed at this time',
  // Status
  active: 'Current and valid data',
  pending: 'Under review or awaiting verification',
  needsReview: 'Marked for human review due to conflict or staleness',
});

// ============================================================
// Utility functions
// ============================================================

/**
 * Get evacuation routes by jurisdiction.
 * @param {string} jurisdiction - The jurisdiction string (e.g. 'Delhi', 'Maharashtra')
 * @returns {Array} Matching evacuation routes
 */
export function getRoutesByJurisdiction(jurisdiction) {
  const j = jurisdiction.toLowerCase().trim();
  return EVACUATION_ROUTES.filter(
    (route) => route.jurisdiction.toLowerCase() === j || route.jurisdiction.toLowerCase().includes(j)
  );
}

/**
 * Get shelter capacity audits by jurisdiction.
 * @param {string} jurisdiction - The jurisdiction string
 * @returns {Array} Matching shelter capacity audits
 */
export function getShelterAuditsByJurisdiction(jurisdiction) {
  const j = jurisdiction.toLowerCase().trim();
  return SHELTER_CAPACITY_AUDITS.filter(
    (audit) => audit.jurisdiction.toLowerCase() === j || audit.jurisdiction.toLowerCase().includes(j)
  );
}

/**
 * Get an evacuation route by ID.
 * @param {string} id - The route ID
 * @returns {Object|undefined} The route or undefined
 */
export function getRouteById(id) {
  return EVACUATION_ROUTES.find((route) => route.id === id);
}

/**
 * Get a shelter capacity audit by shelter ID.
 * @param {string} shelterId - The shelter ID
 * @returns {Object|undefined} The audit or undefined
 */
export function getShelterAuditByShelterId(shelterId) {
  return SHELTER_CAPACITY_AUDITS.find((audit) => audit.shelterId === shelterId);
}

/**
 * Add a community observation to a route or shelter.
 * Observations are private until explicitly shared and moderated.
 * @param {string} targetId - The route or shelter audit ID
 * @param {Object} observation - The observation data
 * @returns {Object} The created observation entry
 */
export function addCommunityObservation(targetId, observation) {
  const observationEntry = {
    id: `obs-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    ...observation,
    isOfficial: false,
    effectivePeriod: {
      ...observation.effectivePeriod,
      verifiedAt: null, // Community observations are not verified by authority
    },
    communityObservations: [], // This observation may receive further observations
    auditHistory: [
      {
        id: `h-${Date.now()}`,
        type: 'community_submission',
        byRole: 'citizen',
        byRef: observation.byRef || 'citizen-unknown',
        at: new Date().toISOString(),
        note: observation.note || 'Community submission received.',
      },
    ],
    lowBandwidth: true, // Observations default to low-bandwidth friendly
    plainLanguage: observation.plainLanguage || {
      title: observation.title || 'Community Observation',
      summary: observation.summary || 'Community-submitted observation. Verify with official sources.',
      keyInstructions: observation.keyInstructions || ['Verify with official sources before relying.'],
    },
    glossaryTerms: observation.glossaryTerms || [],
    status: AUDIT_ENTRY_STATUS.ACTIVE,
    lastVerified: null,
    confidence: CONFIDENCE_LEVEL.LOW,
  };

  // Find and update the target
  const targetRoute = getRouteById(targetId);
  if (targetRoute) {
    targetRoute.communityObservations = [...(targetRoute.communityObservations || []), observationEntry];
    return observationEntry;
  }

  const targetAudit = getShelterAuditByShelterId(targetId);
  if (targetAudit) {
    targetAudit.communityObservations = [...(targetAudit.communityObservations || []), observationEntry];
    return observationEntry;
  }

  // If no matching target, return the entry anyway (caller can handle storage)
  return observationEntry;
}

/**
 * Mark a route or audit as stale based on last verified date.
 * @param {Object} entry - The route or audit entry
 * @param {Date} now - Current date (default: now)
 * @returns {Object} The entry with updated status
 */
function markStaleIfNeeded(entry, now = new Date()) {
  const lastVerified = new Date(entry.lastVerified || '');
  const daysSinceVerified = Math.floor(
    (now.getTime() - lastVerified.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (isNaN(daysSinceVerified)) {
    entry.status = AUDIT_ENTRY_STATUS.UNKNOWN;
    return entry;
  }

  if (daysSinceVerified > 365) {
    entry.status = AUDIT_ENTRY_STATUS.UNAVAILABLE;
  } else if (daysSinceVerified > 90) {
    entry.status = AUDIT_ENTRY_STATUS.STALE;
  } else if (daysSinceVerified > 30) {
    entry.status = AUDIT_ENTRY_STATUS.ACTIVE; // still active but aging
  }

  return entry;
}

/**
 * Validate that a record has required fields.
 * Returns array of error messages (empty = valid).
 * @param {Object} record - The record to validate
 * @param {boolean} isOfficial - Whether this is an official record
 */
export function validateEvacuationRecord(record, isOfficial = true) {
  const errors = [];

  if (!record.name || typeof record.name !== 'string' || record.name.trim().length === 0) {
    errors.push('Name is required and must be a non-empty string');
  }

  if (!record.jurisdiction || typeof record.jurisdiction !== 'string' || record.jurisdiction.trim().length === 0) {
    errors.push('Jurisdiction is required and must be a non-empty string');
  }

  // Official records must have source URL and effective period
  if (isOfficial) {
    if (!record.source || !record.source.url) {
      errors.push('Official records must have an official source URL');
    }
    if (
      !record.effectivePeriod ||
      !record.effectivePeriod.publishedAt ||
      !record.effectivePeriod.effectiveFrom ||
      !record.effectivePeriod.verifiedAt
    ) {
      errors.push('Official records must have effective period (publishedAt, effectiveFrom, verifiedAt)');
    }
  } else {
    // Community observations need at minimum a note
    if (!record.note || typeof record.note !== 'string' || record.note.trim().length === 0) {
      errors.push('Community observations must have a note/description');
    }
  }

  if (record.capacityTotal !== undefined && typeof record.capacityTotal === 'number' && record.capacityTotal < 1) {
    errors.push('capacityTotal must be at least 1');
  }

  if (record.accessibility) {
    const a = record.accessibility;
    if (a.stepFreeAccess !== undefined && typeof a.stepFreeAccess !== 'boolean') {
      errors.push('stepFreeAccess must be a boolean if provided');
    }
    if (a.wheelchairUser !== undefined && typeof a.wheelchairUser !== 'boolean') {
      errors.push('wheelchairUser must be a boolean if provided');
    }
  }

  return errors;
}

/**
 * Compute freshness state for a record's effective period.
 * @param {Object} entry - The route or audit entry with effectivePeriod
 * @param {Date} [referenceDate] - Reference date (defaults to now)
 * @returns {Object} Freshness state
 */
export function computeRecordFreshness(entry, referenceDate = new Date()) {
  const { publishedAt, effectiveFrom, verifiedAt } = entry.effectivePeriod || {};

  // If no effective period, state is unknown
  if (!publishedAt || !effectiveFrom || !verifiedAt) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }

  const parsed = new Date(referenceDate);
  const lastVerified = new Date(verifiedAt);

  if (Number.isNaN(lastVerified.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }

  const diffMs = parsed.getTime() - lastVerified.getTime();
  const ageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (ageDays < 0) {
    return { state: 'future-dated', ageDays, needsReview: true };
  }

  if (ageDays <= 30) {
    return { state: 'fresh', ageDays, needsReview: false };
  }

  if (ageDays <= 90) {
    return { state: 'aging', ageDays, needsReview: false };
  }

  if (ageDays <= 365) {
    return { state: 'stale', ageDays, needsReview: true };
  }

  return { state: 'unavailable', ageDays, needsReview: true };
}

console.log('Evacuation Routes and Shelter Capacity Audit data model loaded.');
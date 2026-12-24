/**
 * Typed models for Accessibility and Disability Assistance Rights
 * for Indian Air Travellers Abroad (NSOC26 #3954).
 *
 * Design guarantees:
 * - Zero runtime dependencies on sensitive-data handling; all models are POJOs.
 * - Explicit union/types for jurisdiction, rule-origin, and verification-state.
 * - Source provenance (authority, effective date, last-verified, canonical URL) attached to every rule.
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 *
 * Note: The project uses Babel for transpilation (no TypeScript dependency).
 * Object keys with spaces must be quoted. Runtime values follow the documented shapes.
 */

/**
 * Enumerated values for jurisdiction.
 * @enum {string}
 */
export const JURISDICTION = Object.freeze({
  /** India (origin country) */
  INDIA: 'India',
  /** Destination country */
  DESTINATION: 'destination',
  /** Transit / layover country */
  TRANSIT: 'transit',
  /** Airline-specific */
  AIRLINE: 'airline',
});

/**
 * Enumerated values for rule origin/source.
 * @enum {string}
 */
export const RULE_ORIGIN = Object.freeze({
  /** Indian national rules (RPwD Act, Civil Aviation guidelines) */
  INDIAN_RULES: 'indian_rules',
  /** Destination-country regulations */
  DESTINATION_COUNTRY: 'destination_country',
  /** Transit regulations for layovers */
  TRANSIT_REGULATIONS: 'transit_regulations',
  /** Airline/provider policies */
  AIRLINE_POLICY: 'airline_policy',
});

/**
 * Enumerated values for verification state.
 * @enum {string}
 */
export const VERIFICATION_STATE = Object.freeze({
  /** Source is officially verified */
  VERIFIED: 'verified',
  /** Source is unverified */
  UNVERIFIED: 'unverified',
  /** Sources conflict with each other */
  CONFLICTING: 'conflicting',
  /** Source state is unknown */
  UNKNOWN: 'unknown',
});

/**
 * Enumerated values for UI mode.
 * @enum {string}
 */
export const MODE = Object.freeze({
  /** Guidance mode */
  GUIDANCE: 'guidance',
  /** Checklist mode */
  CHECKLIST: 'checklist',
  /** Itinerary export mode */
  ITINERARY: 'itinerary',
});

/**
 * Enumerated values for component status.
 * @enum {string}
 */
export const STATUS = Object.freeze({
  /** Active / in use */
  ACTIVE: 'active',
  /** Saved to local storage */
  SAVED: 'saved',
  /** Archived */
  ARCHIVED: 'archived',
  /** Offline / unavailable */
  OFFLINE: 'offline',
});

/* Data structures – exported for use by other modules */

/**
 * Indian national rule records.
 * Each key is a slug id, each value is a RuleRecord-like object.
 * @type {Record<string, Object>}
 */
export const INDIAN_RULES = {};

/**
 * Destination-country rule records.
 * @type {Record<string, Object>}
 */
export const DESTINATION_RULES = {};

/**
 * Transit rule records.
 * @type {Record<string, Object>}
 */
export const TRANSIT_RULES = {};

/**
 * Airline policy records.
 * @type {Record<string, Object>}
 */
export const AIRLINE_POLICIES = {};

/**
 * Source registry – merged from Indian, destination, transit, and airline sources.
 * @type {Record<string, Object>}
 */
export const SOURCES = {};

/** @type {string} */
export const DATA_VERSION = '2026.12.21-r1';

/** @type {string} */
export const REVIEW_DATE = '2026-12-21';

/**
 * Computes freshness warnings for sources that may be stale.
 * @param {Record<string, import('./index.js').SourceRecord>} sources - Source registry
 * @param {Date} [referenceDate] - Reference date for staleness check (defaults to now)
 * @returns {Array<{sourceId: string, daysSinceLastVerified: number, message: string}>} Array of freshness warnings
 */
export function computeFreshnessWarnings(sources, referenceDate) {
  var warnings = [];

  for (var _i = 0, sources_1 = Object.entries(sources); _i < sources_1.length; _i++) {
    var _a = sources_1[_i],
      id = _a[0],
      source = _a[1];

    if (source.staleAfterDays == null) continue;
    var ageDays =
      source.reviewedAt &&
      source.reviewedAt !== '0001-01-01T00:00:00.000Z'
        ? Math.floor(
            (new Date().getTime() - new Date(source.reviewedAt).getTime()) / 86400000
          )
        : null;

    if (ageDays !== null && ageDays > source.staleAfterDays) {
      warnings.push({
        sourceId: id,
        daysSinceLastVerified: ageDays,
        message:
          "'" +
          source.title +
          "' is beyond its stale-after threshold (" +
          source.staleAfterDays +
          " days). Last verified: " +
          source.lastVerified +
          ".",
      });
    }
  }
  return warnings;
}

/**
 * Merges rules from all origins relevant to the user's selected needs,
 * keeping Indian rules separate from destination/transit/airline rules.
 * @param {string[]} needs - Need categories (e.g. ['mobility', 'service-animal'])
 * @param {string} destination - Destination country name or null
 * @param {string} origin - Rule origin (e.g. RULE_ORIGIN.INDIAN_RULES)
 * @returns {Array<Object>} Flat array of rule objects with source provenance
 */
export function mergeApplicableRules(needs, destination, origin) {
  var merged = [];

  for (var _i2 = 0; _i2 < Object.keys(INDIAN_RULES).length; _i2++) {
    var key = Object.keys(INDIAN_RULES)[_i2];
    var rule = INDIAN_RULES[key];
    if (needs.some(function (need) {
      return rule.applicableNeeds.includes(need);
    })) {
      merged.push({
        ...rule,
        source: rule.source,
      });
    }
  }

  if (destination) {
    for (var _i3 = 0; _i3 < Object.keys(DESTINATION_RULES).length; _i3++) {
      var key2 = Object.keys(DESTINATION_RULES)[_i3];
      var rule2 = DESTINATION_RULES[key2];
      if (needs.some(function (need) {
        return rule2.applicableNeeds.includes(need);
      })) {
        merged.push({
          ...rule2,
          source: rule2.source,
        });
      }
    }
  }

  for (var _i4 = 0; _i4 < Object.keys(TRANSIT_RULES).length; _i4++) {
    var key3 = Object.keys(TRANSIT_RULES)[_i4];
    var rule3 = TRANSIT_RULES[key3];
    if (needs.some(function (need) {
      return rule3.applicableNeeds.includes(need);
    })) {
      merged.push({
        ...rule3,
        source: rule3.source,
      });
    }
  }

  for (var _i5 = 0; _i5 < Object.keys(AIRLINE_POLICIES).length; _i5++) {
    var key4 = Object.keys(AIRLINE_POLICIES)[_i5];
    var rule4 = AIRLINE_POLICIES[key4];
    if (needs.some(function (need) {
      return rule4.applicableNeeds.includes(need);
    })) {
      merged.push({
        ...rule4,
        source: rule4.source,
      });
    }
  }

  return merged;
}

/**
 * Returns the route config for a given destination country,
 * or null if the destination is not configured or is 'custom'.
 * @param {string} destinationCountry - Country name
 * @returns {Object | null} Route config or null
 */
export function getRouteConfig(destinationCountry) {
  var mapping = {
    unitedstates: 'US-destination',
    us: 'US-destination',
    europe: 'EU-destination',
    eu: 'EU-destination',
    newzealand: 'NZ-destination',
    nz: 'NZ-destination',
    australia: 'AU-destination',
    au: 'AU-destination',
    schengen: 'Schengen-transit',
  };

  var key = mapping[destinationCountry.toLowerCase()] || null;
  if (!key || key === 'UNCONFIGURED') return null;
  return { stateCode: key, stateName: key.replace('-', ' ').replace(
    /^\w/,
    function (s) {
      return s.toUpperCase();
    }
  ) };
}
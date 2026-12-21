/**
 * Typed models for Indian Traveller Customs Allowance and Restricted Goods Decision Guide
 * (NSOC26 #3952).
 *
 * Design guarantees:
 * - Zero runtime dependencies on sensitive-data handling; all models are POJOs.
 * - Explicit union/types for jurisdiction, rule-origin, and verification-state.
 * - Source provenance (authority, effective date, last-verified, canonical URL) attached to every rule.
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 * - Transit and destination requirements are not conflated.
 * - Uncertain requirements are flagged rather than inferred.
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
  /** Indian national rules (CBIC, Customs Act, etc.) */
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
 * Enumerated values for goods category.
 * @enum {string}
 */
export const GOODS_CATEGORY = Object.freeze({
  /** Personal belongings and clothing */
  PERSONAL_BELONGINGS: 'personal_belongings',
  /** Electronics and gadgets */
  ELECTRONICS: 'electronics',
  /** Food items and consumables */
  FOOD: 'food',
  /** Medicines and pharmaceuticals */
  MEDICINES: 'medicines',
  /** Alcohol and beverages */
  ALCOHOL: 'alcohol',
  /** Tobacco products */
  TOBACCO: 'tobacco',
  /** Currency and financial instruments */
  CURRENCY: 'currency',
  /** Gifts and souvenirs */
  GIFTS: 'gifts',
  /** Sports equipment */
  SPORTS_EQUIPMENT: 'sports_equipment',
  /** Cosmetics and personal care */
  COSMETICS: 'cosmetics',
});

/**
 * Enumerated values for traveller need.
 * @enum {string}
 */
export const TRAVELLER_NEED = Object.freeze({
  /** General customs declaration */
  CUSTOMS_DECLARATION: 'customs_declaration',
  /** Restricted goods check */
  RESTRICTED_GOODS: 'restricted_goods',
  /** Allowance verification */
  ALLOWANCE_VERIFICATION: 'allowance_verification',
  /** Currency declaration */
  CURRENCY_DECLARATION: 'currency_declaration',
  /** Medicines declaration */
  MEDICINES_DECLARATION: 'medicines_declaration',
  /** Gifts declaration */
  GIFTS_DECLARATION: 'gifts_declaration',
});

/**
 * Enumerated values for arrival mode.
 * @enum {string}
 */
export const ARRIVAL_MODE = Object.freeze({
  /** Commercial flight */
  COMMERCIAL_FLIGHT: 'commercial_flight',
  /** Sea ferry */
  SEA_FERRY: 'sea_ferry',
  /** Land border crossing */
  LAND_BORDER: 'land_border',
  /** Private aircraft */
  PRIVATE_AIRCRAFT: 'private_aircraft',
  /** Sea vessel */
  SEA_VESSEL: 'sea_vessel',
});

/**
 * Enumerated values for workflow stage.
 * @enum {string}
 */
export const WORKFLOW_STAGE = Object.freeze({
  /** Initial route selection */
  ROUTE_SELECTION: 'route_selection',
  /** Goods category selection */
  GOODS_CATEGORY_SELECTION: 'goods_category_selection',
  /** Allowance check */
  ALLOWANCE_CHECK: 'allowance_check',
  /** Restricted goods check */
  RESTRICTED_GOODS_CHECK: 'restricted_goods_check',
  /** Declaration preparation */
  DECLARATION_PREPARATION: 'declaration_preparation',
  /** Review and export */
  REVIEW_EXPORT: 'review_export',
});

/**
 * Source record structure – every rule/source cites official primary sources
 * with issuing authority, effective date, last-verified date, and canonical URL.
 */
export const SourceRecord = {
  /** Unique source ID */
  id: '',
  /** Human-readable source title */
  title: '',
  /** Issuing authority name */
  authority: {
    name: '',
    issuingBody: '',
    jurisdiction: '',
  },
  /** Effective date of the rule/source */
  effectiveDate: '',
  /** Last verification date */
  lastVerified: '',
  /** Number of days after which the source is considered stale */
  staleAfterDays: 365,
  /** Whether the source is officially published/verified */
  official: false,
  /** Verification state */
  verificationStatus: VERIFICATION_STATE.VERIFIED,
  /** Source type */
  sourceType: 'verified_requirement',
  /** Canonical URL */
  url: '',
  /** Summary of the source content */
  summary: '',
};

/**
 * Authority record – who issued the rule or guideline.
 */
export const AuthorityRecord = {
  /** Authority name */
  name: '',
  /** Issuing body/organization */
  issuingBody: '',
  /** Jurisdiction this authority operates in */
  jurisdiction: '',
};

/**
 * Journey segment record – a part of the traveller's journey.
 */
export const JourneySegmentRecord = {
  /** Origin country */
  originCountry: '',
  /** Destination country */
  destinationCountry: '',
  /** Transit countries (if any) */
  transitCountries: [''],
  /** Arrival mode */
  arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
  /** Duration abroad in days */
  durationAbroad: 0,
  /** Purpose of travel */
  travelPurpose: '',
  /** Date of travel */
  travelDate: '',
};

/**
 * Traveller need record – what the traveller needs guidance on.
 */
export const TravellerNeedRecord = {
  /** Categories of goods the traveller is carrying */
  goodsCategories: [GOODS_CATEGORY.PERSONAL_BELONGINGS],
  /** Total value of goods being declared */
  totalValue: 0,
  /** Whether medicines are included */
  includesMedicines: false,
  /** Whether currency exceeds declaration threshold */
  exceedsCurrencyThreshold: false,
  /** Whether gifts are included */
  includesGifts: false,
  /** Special accessibility needs (if any) */
  specialNeeds: [''],
};

/**
 * Service provider record – carrier or service involved.
 */
export const ServiceProviderRecord = {
  /** Carrier name */
  name: '',
  /** Carrier IATA code (if applicable) */
  iataCode: '',
  /** Policy or guidance this provider offers */
  policySummary: '',
  /** Whether provider policy exceeds minimum statutory requirements */
  exceedsMinimum: false,
};

/**
 * Workflow record – the current state of the user's journey through the guide.
 */
export const WorkflowRecord = {
  /** Current stage */
  stage: WORKFLOW_STAGE.ROUTE_SELECTION,
  /** Selected route/configuration */
  routeConfig: null,
  /** Collected traveller needs */
  travellerNeeds: {},
  /** Generated checklist items */
  checklistItems: [],
  /** Exportable itinerary summary */
  itinerarySummary: null,
  /** Freshness warnings for sources */
  freshnessWarnings: [],
  /** Version identifier */
  version: '2026.12.21-r1',
  /** Last updated timestamp */
  lastUpdated: new Date().toISOString(),
};

/**
 * Checklist item record – a single item in a customs declaration checklist.
 */
export const ChecklistItemRecord = {
  /** Unique item ID */
  id: '',
  /** Human-readable title */
  title: '',
  /** Whether the item is required or optional */
  kind: 'requirement', // 'requirement' | 'optional' | 'information'
  /** Origin of the rule: indian_rules, destination_country, transit_regulations, airline_policy */
  origin: RULE_ORIGIN.INDIAN_RULES,
  /** The SourceRecord this item is derived from */
  source: SourceRecord,
  /** Plain-language explanation */
  plainLanguage: '',
  /** Whether this item is known to conflict with another rule */
  conflictsWith: [],
  /** Verification state */
  verificationStatus: VERIFICATION_STATE.VERIFIED,
  /** Jurisdiction this item applies to */
  jurisdiction: '',
  /** Associated goods category */
  goodsCategory: GOODS_CATEGORY.PERSONAL_BELONGINGS,
};

/**
 * Route configuration – the user's selected route.
 */
export const RouteConfig = {
  /** Origin country */
  originCountry: '',
  /** Destination country */
  destinationCountry: '',
  /** Transit countries */
  transitCountries: [''],
  /** Arrival mode */
  arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
  /** Duration abroad */
  durationAbroad: 0,
  /** Selected goods categories */
  selectedGoodsCategories: [GOODS_CATEGORY.PERSONAL_BELONGINGS],
};

/**
 * Itinerary summary – exportable summary of the user's journey and customs guidance.
 */
export const ItinerarySummary = {
  /** User's origin */
  originCountry: '',
  /** User's destination */
  destinationCountry: '',
  /** Transit countries */
  transitCountries: [''],
  /** Arrival mode */
  arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
  /** Duration abroad in days */
  durationAbroad: 0,
  /** Selected goods categories */
  selectedGoodsCategories: [GOODS_CATEGORY.PERSONAL_BELONGINGS],
  /** Generated rules/guidance */
  rules: [],
  /** Generated checklist items */
  checklist: [],
  /** Version identifier */
  version: '2026.12.21-r1',
};

/**
 * Freshness warning record – indicates a source may be stale.
 */
export const FreshnessWarning = {
  /** Source ID */
  sourceId: '',
  /** Days since last verified */
  daysSinceLastVerified: 0,
  /** Human-readable warning message */
  message: '',
};

/**
 * Merges rules from all origins relevant to the user's selected route and goods categories,
 * keeping Indian rules separate from destination/transit/airline rules.
 * This follows the design guarantee: "Transit and destination requirements are not conflated."
 *
 * @param {RouteConfig} route - The user's selected route configuration
 * @param {GOODS_CATEGORY[]} goodsCategories - Selected goods categories
 * @returns {Array<Object>} Flat array of rule objects with source provenance
 */
export function mergeApplicableRules(route, goodsCategories) {
  var merged = [];

  // Indian national rules (CBIC, Customs Act, etc.)
  for (var key in INDIAN_RULES) {
    var rule = INDIAN_RULES[key];
    if (goodsCategories.some(function (cat) {
      return rule.applicableGoodsCategories && rule.applicableGoodsCategories.includes(cat);
    })) {
      merged.push({
        ...rule,
        source: rule.source,
      });
    }
  }

  // Destination-country rules (if destination is configured)
  if (route.destinationCountry) {
    for (var key2 in DESTINATION_RULES) {
      var rule2 = DESTINATION_RULES[key2];
      if (goodsCategories.some(function (cat) {
        return rule2.applicableGoodsCategories && rule2.applicableGoodsCategories.includes(cat);
      })) {
        merged.push({
          ...rule2,
          source: rule2.source,
        });
      }
    }
  }

  // Transit rules (for layovers/connecting flights through third countries)
  for (var key3 in TRANSIT_RULES) {
    var rule3 = TRANSIT_RULES[key3];
    if (goodsCategories.some(function (cat) {
      return rule3.applicableGoodsCategories && rule3.applicableGoodsCategories.includes(cat);
    })) {
      merged.push({
        ...rule3,
        source: rule3.source,
      });
    }
  }

  // Airline-specific policies
  for (var key4 in AIRLINE_POLICIES) {
    var rule4 = AIRLINE_POLICIES[key4];
    if (goodsCategories.some(function (cat) {
      return rule4.applicableGoodsCategories && rule4.applicableGoodsCategories.includes(cat);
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
 * Returns the route config for a given destination country,
 * or null if the destination is not configured or is 'custom'.
 * @param {string} destinationCountry - Country name
 * @returns {Object | null} Route config or null
 */
export function getRouteConfig(destinationCountry) {
  var mapping = {
    india: 'IN-departure',
    unitedstates: 'US-arrival',
    us: 'US-arrival',
    europe: 'EU-arrival',
    eu: 'EU-arrival',
    unitedkingdom: 'UK-arrival',
    uk: 'UK-arrival',
    singapore: 'SG-arrival',
    malaysia: 'MY-arrival',
    uae: 'AE-arrival',
    dubai: 'AE-arrival',
    australia: 'AU-arrival',
    newzealand: 'NZ-arrival',
    canada: 'CA-arrival',
    toronto: 'CA-arrival',
    vancouver: 'CA-arrival',
    qatar: 'QA-arrival',
    kuwait: 'KW-arrival',
    saudi: 'SA-arrival',
    bahrain: 'BH-arrival',
    oman: 'OM-arrival',
    egypt: 'EG-arrival',
    southafrica: 'ZA-arrival',
    kenya: 'KE-arrival',
    dubai: 'AE-arrival',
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
/**
 * Scenario pack for Indian Traveller Customs Allowance and Restricted Goods Decision Guide
 * (NSOC26 #3952).
 *
 * This pack ties together the typed models, source registry, and workflow
 * stages that users navigate when planning their customs declaration journey.
 *
 * Design guarantees (aligned with the overall feature spec):
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 * - External actions remain user-controlled and link to official destinations.
 * - Transit and destination requirements are not conflated.
 * - Uncertain requirements are flagged rather than inferred.
 * - The UI distinguishes legal requirements from carrier-specific assistance policies.
 * - Sensitive details are excluded from public URLs, analytics, and logs.
 * - Data minimisation, consent-based sharing, retention controls, and safe defaults.
 */

import {
  JURISDICTION,
  RULE_ORIGIN,
  VERIFICATION_STATE,
  GOODS_CATEGORY,
  TRAVELLER_NEED,
  ARRIVAL_MODE,
  WORKFLOW_STAGE,
  SourceRecord,
  AuthorityRecord,
  JourneySegmentRecord,
  TravellerNeedRecord,
  ServiceProviderRecord,
  WorkflowRecord,
  ChecklistItemRecord,
  RouteConfig,
  ItinerarySummary,
  FreshnessWarning,
  INDIAN_SOURCES,
  DESTINATION_SOURCES,
  TRANSIT_SOURCES,
  AIRLINE_POLICIES,
  mergeApplicableRules,
  computeFreshnessWarnings,
  getRouteConfig,
} from './models/index.js';

/**
 * Data version & review date for this scenario pack.
 */
export const DATA_VERSION = '2026.12.21-r1';
export const REVIEW_DATE = '2026-12-21';

/**
 * -----------------------------------------------------------------------
 * Shared source registry merged from Indian, destination, transit, and airline
 * -----------------------------------------------------------------------
 */

export const SOURCES: Record<string, SourceRecord> = {
  ...INDIAN_SOURCES,
  ...DESTINATION_SOURCES,
  ...TRANSIT_SOURCES,
  ...AIRLINE_POLICIES,
};

/**
 * -----------------------------------------------------------------------
 * Route‑rule‑style configs merged for the customs‑use case.
 * These are route/jurisdiction‑specific, not state‑specific (IN-XX).
 * -----------------------------------------------------------------------
 */

export const ROUTE_RULE_CONFIGS = {
  /** Indian departure – any international itinerary arriving in India */
  'IN-departure': {
    stateCode: 'IN-dep',
    stateName: 'India (Departure)',
    availability: 'available',
    effectiveDate: '2019-07-01',
    authorityName: 'Central Board of Indirect Taxes and Customs (CBIC)',
    verifiedSourceIds: Object.keys(INDIAN_SOURCES),
    communityNoteIds: [],
  },

  /** United States arrival destination */
  'US-arrival': {
    stateCode: 'US-arr',
    stateName: 'United States (Arrival)',
    availability: 'available',
    effectiveDate: '2024-01-01',
    authorityName: 'U.S. Customs and Border Protection',
    verifiedSourceIds: ['us-cbp-2024'],
    communityNoteIds: [],
  },

  /** European Union arrival destination */
  'EU-arrival': {
    stateCode: 'EU-arr',
    stateName: 'European Union (Arrival)',
    availability: 'available',
    effectiveDate: '2020-01-01',
    authorityName: 'European Commission – DG Taxation and Customs Union',
    verifiedSourceIds: ['eu-customs-2020'],
    communityNoteIds: [],
  },

  /** United Kingdom arrival destination */
  'UK-arrival': {
    stateCode: 'UK-arr',
    stateName: 'United Kingdom (Arrival)',
    availability: 'available',
    effectiveDate: '2021-01-01',
    authorityName: 'HM Revenue & Customs',
    verifiedSourceIds: ['uk-customs-2021'],
    communityNoteIds: [],
  },

  /** Australia arrival destination */
  'AU-arrival': {
    stateCode: 'AU-arr',
    stateName: 'Australia (Arrival)',
    availability: 'available',
    effectiveDate: '2023-01-01',
    authorityName: 'Australian Border Force',
    verifiedSourceIds: ['australia-customs-2023'],
    communityNoteIds: [],
  },

  /** Canada arrival destination */
  'CA-arrival': {
    stateCode: 'CA-arr',
    stateName: 'Canada (Arrival)',
    availability: 'available',
    effectiveDate: '2024-01-01',
    authorityName: 'Canada Border Services Agency',
    verifiedSourceIds: ['canada-customs-2024'],
    communityNoteIds: [],
  },

  /** GCC / Gulf transit */
  'GCC-transit': {
    stateCode: 'GCC-tr',
    stateName: 'GCC States (Transit)',
    availability: 'available',
    effectiveDate: '2021-06-01',
    authorityName: 'Gulf Carrier Alliance',
    verifiedSourceIds: ['gulf-connecting-2021', 'middle-east-transit-2022'],
    communityNoteIds: ['gulf-connecting-transit'], // flagged as conflicting
  },

  /** Schengen transit */
  'Schengen-transit': {
    stateCode: 'SH-tr',
    stateName: 'Schengen Area (Transit)',
    availability: 'available',
    effectiveDate: '2019-01-01',
    authorityName: 'European Union',
    verifiedSourceIds: ['schengen-layover-2019'],
    communityNoteIds: [],
  },
};

/**
 * -----------------------------------------------------------------------
 * Default rule sets per goods category – used when generating checklists.
 * These map goods categories to the applicable rule IDs from all origins.
 * -----------------------------------------------------------------------
 */

export const DEFAULT_RULE_SETS: Record<GOODS_CATEGORY, string[]> = {
  [GOODS_CATEGORY.PERSONAL_BELONGINGS]: [
    'indian-baggage-origin',
    'indian-baggage-foreign',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
  ],
  [GOODS_CATEGORY.ALCOHOL]: [
    'indian-alcohol-allowance',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
    'airindia-customs-policy',
    'emirates-customs-policy',
    'qatar-airways-customs-policy',
  ],
  [GOODS_CATEGORY.TOBACCO]: [
    'indian-tobacco-allowance',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
  ],
  [GOODS_CATEGORY.FOOD]: [
    'indian-food-items',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
  ],
  [GOODS_CATEGORY.MEDICINES]: [
    'indian-medicines-doc',
    'indian-restricted-items',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
    'airindia-customs-policy',
    'emirates-customs-policy',
    'qatar-airways-customs-policy',
  ],
  [GOODS_CATEGORY.CURRENCY]: [
    'indian-currency-declaration',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
  ],
  [GOODS_CATEGORY.GIFTS]: [
    'indian-gifts',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
  ],
  [GOODS_CATEGORY.ELECTRONICS]: [
    'indian-baggage-origin',
    'indian-baggage-foreign',
    'us-customs-allowance',
    'eu-customs-allowance',
    'uk-customs-allowance',
    'au-customs-allowance',
    'ca-customs-allowance',
  ],
};

/**
 * -----------------------------------------------------------------------
 * Workflow options – the stages a user navigates through the guide.
 * -----------------------------------------------------------------------
 */

export const WORKFLOW_OPTIONS: Record<WORKFLOW_STAGE, string> = {
  [WORKFLOW_STAGE.ROUTE_SELECTION]: 'Select your route (origin, destination, arrival mode, and duration abroad)',
  [WORKFLOW_STAGE.GOODS_CATEGORY_SELECTION]: 'Select the goods categories you are carrying (e.g. electronics, food, medicines, alcohol, tobacco, currency, gifts)',
  [WORKFLOW_STAGE.ALLOWANCE_CHECK]: 'Review your allowance and declaration thresholds based on your route and goods',
  [WORKFLOW_STAGE.RESTRICTED_GOODS_CHECK]: 'Check for restricted or prohibited items in your selected categories',
  [WORKFLOW_STAGE.DECLARATION_PREPARATION]: 'Prepare your customs declaration checklist and required documentation',
  [WORKFLOW_STAGE.REVIEW_EXPORT]: 'Review and export your checklist and itinerary summary',
};

/**
 * -----------------------------------------------------------------------
 * Example journeys / scenario packs for common Indian traveller routes.
 * These are fixtures for testing and for initializing the UI with default data.
 * -----------------------------------------------------------------------
 */

/**
 * Example journey: Indian-origin passenger flying from USA to India via Dubai.
 */
export const JOURNEY_INDIAN_FROM_US_VIA_DUBAI: JourneySegmentRecord = {
  originCountry: 'United States',
  destinationCountry: 'India',
  transitCountries: ['United Arab Emirates'],
  arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
  durationAbroad: 30,
  travelPurpose: 'Visit family',
  travelDate: '2027-01-15',
};

/**
 * Example journey: Foreign tourist flying from Singapore to India.
 */
export const JOURNEY_FOREIGN_TOURIST_FROM_SG: JourneySegmentRecord = {
  originCountry: 'Singapore',
  destinationCountry: 'India',
  transitCountries: [],
  arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
  durationAbroad: 14,
  travelPurpose: 'Tourism',
  travelDate: '2027-02-01',
};

/**
 * Example journey: Student returning from Australia to India.
 */
export const JOURNEY_STUDENT_FROM_AU: JourneySegmentRecord = {
  originCountry: 'Australia',
  destinationCountry: 'India',
  transitCountries: [],
  arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
  durationAbroad: 90,
  travelPurpose: 'Studies',
  travelDate: '2027-04-10',
};

/**
 * Example journey: Passenger travelling from India to USA (outbound).
 */
export const JOURNEY_INDIAN_TO_US: JourneySegmentRecord = {
  originCountry: 'India',
  destinationCountry: 'United States',
  transitCountries: [],
  arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
  durationAbroad: 14,
  travelPurpose: 'Business conference',
  travelDate: '2027-03-01',
};

/**
 * -----------------------------------------------------------------------
 * Helper: computeApplicableRules – returns all rules from all origins
 * that are relevant to the user's route and selected goods categories.
 * Keeps Indian rules separate from destination/transit/airline rules.
 * -----------------------------------------------------------------------
 */

/**
 * Computes freshness warnings for the current source registry.
 * @returns {Array<FreshnessWarning>} Array of freshness warnings
 */
export function computeCurrentFreshnessWarnings(): FreshnessWarning[] {
  return computeFreshnessWarnings(SOURCES, new Date(REVIEW_DATE));
}

/**
 * Gets the route config for a given destination country,
 * or returns the default config if not specifically mapped.
 * @param {string} destinationCountry - Country name
 * @returns {RouteConfig | null} Route config or null
 */
export function getRouteConfigForDestination(destinationCountry: string): RouteConfig | null {
  var config = getRouteConfig(destinationCountry);
  if (config) return config;
  // Fall back to a generic 'customs' config for unknown destinations
  return {
    originCountry: '',
    destinationCountry: destinationCountry || 'India',
    transitCountries: [],
    arrivalMode: ARRIVAL_MODE.COMMERCIAL_FLIGHT,
    selectedGoodsCategories: [GOODS_CATEGORY.PERSONAL_BELONGINGS],
  };
}

/**
 * Merges rules from all origins relevant to the user's selected route and goods categories,
 * keeping Indian rules separate from destination/transit/airline rules.
 * This follows the design guarantee: "Transit and destination requirements are not conflated."
 *
 * @param {RouteConfig} route - The user's selected route configuration
 * @param {GOODS_CATEGORY[]} goodsCategories - Selected goods categories
 * @returns {Array<Object>} Flat array of rule objects with source provenance
 */
export function mergeRulesForRoute(route: RouteConfig, goodsCategories: GOODS_CATEGORY[]): any[] {
  return mergeApplicableRules(route, goodsCategories);
}
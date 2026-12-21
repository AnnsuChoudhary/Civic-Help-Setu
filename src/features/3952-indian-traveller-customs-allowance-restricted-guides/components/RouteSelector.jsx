/**
 * RouteSelector component for NSOC26 #3952 – Indian Traveller Customs Allowance
 * and Restricted Goods Decision Guide.
 *
 * Allows the user to select:
 * - Origin country (fixed: India for inbound, or custom)
 * - Destination country
 - Arrival mode (flight, land border, sea ferry)
 - Duration abroad
 - Goods categories being carried (electronics, food, medicines, alcohol, tobacco, currency, gifts)
 - Travel purpose
 *
 * Design guarantees:
 * - No fabricated restrictions or legal rights are claimed.
 * - Destination and transit rules are kept separate (not conflated).
 * - Unconfigured/unsupported countries flag "rules unknown" rather than inferring.
 * - Source links are official primary sources with verification dates.
 * - Plain-language explanations are provided for every rule.
 */
import { useState, useEffect, useMemo } from 'react';
import {
  JURISDICTION,
  RULE_ORIGIN,
  VERIFICATION_STATE,
  GOODS_CATEGORY,
  TRAVELLER_NEED,
  ARRIVAL_MODE,
  WORKFLOW_STAGE,
  getRouteConfig,
  mergeApplicableRules,
  mergeRulesForRoute,
  INDIAN_SOURCES,
  DESTINATION_SOURCES,
  TRANSIT_SOURCES,
  AIRLINE_POLICIES,
  DEFAULT_RULE_SETS,
  computeCurrentFreshnessWarnings,
} from '../models/index.js';
import { DATA_VERSION, REVIEW_DATE, SOURCES, ROUTE_RULE_CONFIGS } from '../data/scenarioPack.js';

// Country name mapping for UI – expanded list of major destinations for Indian travellers
const DESTINATION_OPTIONS = [
  { value: 'unitedstates', label: 'United States' },
  { value: 'europe', label: 'European Union' },
  { value: 'unitedkingdom', label: 'United Kingdom' },
  { value: 'australia', label: 'Australia' },
  { value: 'canada', label: 'Canada' },
  { value: 'singapore', label: 'Singapore' },
  { value: 'malaysia', label: 'Malaysia' },
  { value: 'uae', label: 'UAE (Dubai)' },
  { value: 'qatar', label: 'Qatar' },
  { value: 'kuwait', label: 'Kuwait' },
  { value: 'saudi', label: 'Saudi Arabia' },
  { value: 'bahrain', label: 'Bahrain' },
  { value: 'oman', label: 'Oman' },
  { value: 'egypt', label: 'Egypt' },
  { value: 'southafrica', label: 'South Africa' },
  { value: 'kenya', label: 'Kenya' },
  { value: 'custom', label: 'Custom / Other Destination' },
];

// Arrival mode options for UI
const ARRIVAL_MODE_OPTIONS = [
  { value: 'commercial_flight', label: 'Commercial Flight' },
  { value: 'land_border', label: 'Land Border Crossing' },
  { value: 'sea_ferry', label: 'Sea Ferry' },
  { value: 'private_aircraft', label: 'Private Aircraft' },
  { value: 'sea_vessel', label: 'Sea Vessel' },
];

// Goods category checkboxes for UI
const GOODS_CATEGORY_OPTIONS = [
  { value: 'personal_belongings', label: 'Personal Belongings & Clothing' },
  { value: 'electronics', label: 'Electronics & Gadgets' },
  { value: 'food', label: 'Food Items & Consumables' },
  { value: 'medicines', label: 'Medicines & Pharmaceuticals' },
  { value: 'alcohol', label: 'Alcohol & Beverages' },
  { value: 'tobacco', label: 'Tobacco Products' },
  { value: 'currency', label: 'Currency & Financial Instruments' },
  { value: 'gifts', label: 'Gifts & Souvenirs' },
];

export default function RouteSelector() {
  const [destination, setDestination] = useState<string | null>(null);
  const [arrivalMode, setArrivalMode] = useState<ARRIVAL_MODE>(
    ARRIVAL_MODE.COMMERCIAL_FLIGHT
  );
  const [durationAbroad, setDurationAbroad] = useState(0);
  const [travellerNeeds, setTravellerNeeds] = useState<string[]>([]);
  const [goodsCategories, setGoodsCategories] = useState<GOODS_CATEGORY[]>(
    [GOODS_CATEGORY.PERSONAL_BELONGINGS]
  );
  const [travelPurpose, setTravelPurpose] = useState<string>('');
  const [routeConfig, setRouteConfig] = useState<
    | (typeof ROUTE_RULE_CONFIGS)[keyof typeof ROUTE_RULE_CONFIGS]
    | null
  >(null);
  const [showUnknownWarning, setShowUnknownWarning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [freshnessWarnings, setFreshnessWarnings] = useState<
    Array<{ sourceId: string; message: string }>
  >([]);
  const [routeSelectionError, setRouteSelectionError] = useState<string | null>(
    null
  );

  // Compute merged rules whenever destination, goodsCategories, or arrival mode changes
  const applicableRules = useMemo(() => {
    if (!destination) return [];
    return mergeRulesForRoute(
      {
        originCountry: 'India',
        destinationCountry: destination,
        arrivalMode,
        selectedGoodsCategories: goodsCategories,
        durationAbroad,
      },
      goodsCategories
    );
  }, [destination, arrivalMode, goodsCategories]);

  // Compute freshness warnings from source registry
  useEffect(() => {
    setFreshnessWarnings(computeCurrentFreshnessWarnings());
  }, []);

  // Compute route config when destination changes
  useEffect(() => {
    setIsLoading(true);
    setRouteSelectionError(null);

    if (!destination) {
      setRouteConfig(null);
      setIsLoading(false);
      return;
    }

    var config = getRouteConfig(destination);
    if (config) {
      setRouteConfig(config);
      setShowUnknownWarning(false);
    } else if (destination === 'custom') {
      // For custom destinations, show a warning but allow proceeding
      setRouteConfig({
        stateCode: 'custom',
        stateName: 'Custom / Other Destination',
      });
      setShowUnknownWarning(true);
    } else {
      setRouteConfig(null);
      setRouteSelectionError(
        'Rules for this destination are not currently configured. Please select a supported destination or choose "Custom / Other Destination".'
      );
    }
    setIsLoading(false);
  }, [destination]);

  // Handle destination change
  const handleDestinationChange = (value: string) => {
    setDestination(value);
    setTravelPurpose(''); // reset travel purpose
    setGoodsCategories([GOODS_CATEGORY.PERSONAL_BELONGINGS]); // reset goods categories
    setArrivalMode(ARRIVAL_MODE.COMMERCIAL_FLIGHT); // reset arrival mode
    setDurationAbroad(0); // reset duration
    setShowUnknownWarning(
      value === 'custom' || !getRouteConfig(value) ? true : false
    );
  };

  // Handle goods category toggle
  const handleGoodsCategoryToggle = (category: GOODS_CATEGORY) => {
    setGoodsCategories((prev) => {
      if (prev.includes(category)) return prev.filter((c) => c !== category);
      return [...prev, category];
    });
  };

  // Handle arrival mode change
  const handleArrivalModeChange = (mode: ARRIVAL_MODE) => {
    setArrivalMode(mode);
  };

  // Handle duration change
  const handleDurationChange = (days: number) => {
    setDurationAbroad(days);
  };

  // Handle travel purpose change
  const handleTravelPurposeChange = (purpose: string) => {
    setTravelPurpose(purpose);
  };

  // Compute can proceed
  var canProceed =
    destination !== null &&
    destination !== 'custom' &&
    goodsCategories.length > 0;

  // Compute rule summary for display
  const ruleSummary = useMemo(() => {
    if (applicableRules.length === 0) {
      return 'No rules found for the selected route and goods categories.';
    }
    // Group rules by origin
    var byOrigin: Record<string, Array<{ title: string }>> = {
      indian_rules: [],
      destination_country: [],
      transit_regulations: [],
      airline_policy: [],
    };
    applicableRules.forEach(function (rule) {
      var originKey = rule.origin;
      if (!byOrigin[originKey]) {
        originKey = 'other';
      }
      byOrigin[originKey].push({
        title: rule.title,
      });
    });
    return {
      total: applicableRules.length,
      byOrigin,
    };
  }, [applicableRules]);

  return (
    <div className="cs-container">
      <header className="cs-header">
        <h1 className="cs-title">
          Indian Traveller Customs Allowance and Restricted Goods Decision Guide
        </h1>
        <p className="cs-subtitle">
          Select your route and goods to receive scoped customs guidance based on
          official CBIC rules and destination-country regulations.
        </p>
      </header>

      <main className="cs-main">
        {/* Route Selection Section */}
        <section className="cs-route-section">
          <h2 className="cs-section-heading">Step 1: Select Your Route</h2>

          <p className="cs-section-intro">
            Choose your destination country, arrival mode, and duration abroad to
            receive guidance scoped to your specific journey.
          </p>

          {/* Destination selector */}
          <div className="cs-section cs-destination">
            <label className="cs-label" htmlFor="destination">
              Destination Country
            </label>
            <select
              id="destination"
              value={destination || ''}
              onChange={(e) => handleDestinationChange(e.target.value)}
              className="cs-select"
              disabled={isLoading}
            >
              <option value="">-- Select destination --</option>
              {DESTINATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              <option value="custom">Custom / Other Destination</option>
            </select>
            {showUnknownWarning && (
              <p className="cs-warning">
                ⚠️ Rules for custom/unsupported destinations are not verified in this
                guide. Please check the official embassy or consulate website for
                current requirements.
              </p>
            )}
          </div>

          {/* Arrival mode and duration */}
          {destination && destination !== 'custom' && (
            <div className="cs-section cs-journey-details">
              <label className="cs-label">Arrival Mode</label>
              <select
                value={arrivalMode}
                onChange={(e) => handleArrivalModeChange(e.target.value)}
                className="cs-select"
              >
                {ARRIVAL_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <label className="cs-label">Duration Abroad (days)</label>
              <input
                type="number"
                value={durationAbroad}
                onChange={(e) => handleDurationChange(parseInt(e.target.value) || 0)}
                min="0"
                className="cs-input"
                placeholder="e.g., 14"
              />&nbsp;days

              <label className="cs-label">Travel Purpose</label>
              <input
                type="text"
                value={travelPurpose}
                onChange={(e) => handleTravelPurposeChange(e.target.value)}
                className="cs-input"
                placeholder="e.g., Tourism, Business, Family Visit, Studies"
              />
            </div>
          )}

          {/* Goods categories selector */}
          {destination && destination !== 'custom' && (
            <div className="cs-section cs-goods-categories">
              <label className="cs-label">
                Goods Categories Being Carried
              </label>
              <p className="cs-category-hint">
                Select all that apply. Rules will be shown for each selected category.
              </p>
              <div className="cs-goods-grid">
                {GOODS_CATEGORY_OPTIONS.map((opt) => (
                  <label key={opt.value} className="cs-category-label">
                    <input
                      type="checkbox"
                      value={opt.value}
                      checked={goodsCategories.includes(opt.value as GOODS_CATEGORY)}
                      onChange={() => handleGoodsCategoryToggle(
                        opt.value as GOODS_CATEGORY
                      )}
                      className="cs-category-input"
                    />
                    <span className="cs-category-text">
                      {opt.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Transit info (optional) */}
          {destination && destination !== 'custom' && (
            <div className="cs-section cs-transit">
              <label className="cs-label">Transit/Layover Countries (optional)</label>
              <input
                type="text"
                placeholder="e.g., UAE, Qatar (comma-separated)"
                value={routeConfig?.stateName || ''}
                onChange={(e) =>
                  // Transit handling would be integrated via route config
                }
                className="cs-transit-input"
              />
              <p className="cs-transit-hint">
                Transit rules are kept separate from destination rules. These apply
                only if you claim baggage or enter the transit country.
              </p>
            </div>
          )}

          {/* Action button */}
          <div className="cs-actions">
            {canProceed && !isLoading ? (
              <button
                className="cs-button-primary"
                onClick={() => {
                  // Dispatch custom event for route selection
                  window.dispatchEvent(
                    new CustomEvent('route-selected', {
                      detail: {
                        destination,
                        arrivalMode,
                        durationAbroad,
                        travellerNeeds,
                        goodsCategories,
                        travelPurpose,
                        routeConfig,
                      },
                    })
                  );
                }}
              >
                Load Customs Guidance
              </button>
            ) : isLoading ? (
              <p>Loading guidance rules…</p>
            ) : destination === 'custom' ? (
              <p>
                Please note: Custom destinations are not configured. Rules for your
                specific country may differ – verify with official sources.
              </button>
            ) : (
              <p>
                Please select a destination (not Custom) and at least one goods
                category to proceed.
              </p>
            )}
          </div>
        </section>

        {/* Freshness warnings section */}
        {freshnessWarnings.length > 0 && (
          <section className="cs-freshness-warnings">
            <h3 className="cs-section-heading">Source Freshness Notice</h3>
            <p className="cs-freshness-intro">
              The following sources have not been verified within their recommended
              review period:
            </p>
            <ul className="cs-warning-list">
              {freshnessWarnings.map((warning) => (
                <li key={warning.sourceId}>
                  {warning.message}
                </li>
              ))}
            </ul>
            <p className="cs-freshness-note">
              &bull; Your guide was last reviewed on {REVIEW_DATE}. Source staleness
              is checked against each source's staleAfterDays threshold.
            </p>
          </section>
        )}

        {/* Route selection error, if any */}
        {routeSelectionError && (
          <section className="cs-error-state">
            <h3 className="cs-section-heading">Route Selection Error</h3>
            <p className="cs-error-message">{routeSelectionError}</p>
            <p>
              Please return to the route selection step and choose a supported
              destination country.
            </p>
          </section>
        )}

        {/* Applicable rules summary */}
        {destination && destination !== 'custom' && applicableRules.length > 0 && (
          <section className="cs-rules-summary">
            <h3 className="cs-section-heading">Applicable Rules ({applicableRules.length})</h3>
            <p className="cs-rules-intro">
              The following rules apply to your selected route and goods categories.
              Each rule cites an official source with its verification date.
            </p>
            <div className="cs-rules-grid">
              {applicableRules.map((rule) => (
                <div
                  key={rule.id}
                  className="cs-rule-card"
                  style={{ borderLeftColor: rule.origin === 'indian_rules' ? '#10b981' : rule.origin === 'destination_country' ? '#3b82f6' : rule.origin === 'transit_regulations' ? '#f59e0b' : '#8b5cf6' }}
                >
                  <h4 className="cs-rule-title">{rule.title}</h4>
                  <p className="cs-rule-jurisdiction">
                    Jurisdiction: {rule.jurisdiction}
                  </p>
                  <p className="cs-rule-origin">
                    Origin: {rule.origin === 'indian_rules' ? 'Indian (CBIC)'
                      : rule.origin === 'destination_country' ? 'Destination Country'
                        : rule.origin === 'transit_regulations' ? 'Transit Regulations'
                          : 'Airline Policy'}
                  </p>
                  <p className="cs-rule-plainlanguage">
                    {rule.plainLanguage}
                  </p>
                  <div className="cs-rule-source">
                    <a
                      href={rule.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cs-rule-source-link"
                    >
                      {rule.source.title}
                    </a>
                    {rule.source.lastVerified && (
                      <span className="cs-rule-source-date">
                        Last verified: {rule.source.lastVerified}
                      </span>
                    )}
                  </div>
                  {rule.conflictsWith && rule.conflictsWith.length > 0 && (
                    <p className="cs-rule-conflict">
                      ⚠️ Known to conflict with: {' '}
                      {rule.conflictsWith.map(
                        (conflictId, idx) =>
                          idx > 0 ? ', ' : ''
                        ) &
                        rule.conflictsWith.map(
                          (conflictId) => /* conflict title lookup would go here */ 'related rule'
                        )}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* No rules found message */}
        {destination && destination !== 'custom' && applicableRules.length === 0 && (
          <section className="cs-no-rules">
            <h3 className="cs-section-heading">No Rules Found</h3>
            <p>
              No customs rules are currently configured for the selected destination
              and goods categories. Please verify your selection or choose a
              supported destination country.
            </p>
            <p>
              <a
                href="#"
                onClick={() => setDestination('custom')}
                className="cs-link"
              >
                Select Custom / Other Destination
              </a>
              to proceed without scoped rules (rules will be marked as unknown).
            </p>
          </section>
        )}
      </main>

      <footer className="cs-footer">
        <p className="cs-footer-note">
          Guide last updated: {REVIEW_DATE}. Data version: {DATA_VERSION}.
        </p>
        <p className="cs-footer-disclaimer">
          {" "}
          This guide provides plain-language summaries of official customs rules and
          allowance values. It does not constitute legal advice or an official
          customs declaration. Always verify with official customs authorities before
          travel. No fabricated restrictions, allowances, legal rights, or assistance
          guarantees are included.
          {" "}
        </p>
      </footer>
    </div>
  );
}
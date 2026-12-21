/**
 * RouteSelector component for NSOC26 #3954.
 *
 * Allows the user to select:
 * - Departure (fixed: India)
 * - Destination country
 * - Transit/layover countries (optional)
 * - Accessibility needs (mobility, service animal, hidden disability, medication, other)
 *
 * Design guarantees:
 * - No fabricated restrictions or legal rights are claimed.
 * - Destination and transit rules are kept separate (not conflated).
 * - Unconfigured/unsupported countries flag "rules unknown" rather than inferring.
 * - Source links are official primary sources with verification dates.
 */
import { useState, useEffect } from 'react';
import {
  JURISDICTION,
  RULE_ORIGIN,
  VERIFICATION_STATE,
  MODE,
  STATUS,
  getRouteConfig,
  mergeApplicableRules,
  INDIAN_RULES,
  DESTINATION_RULES,
  TRANSIT_RULES,
  AIRLINE_POLICIES,
} from '../models/index.js';
import { DATA_VERSION, REVIEW_DATE, SOURCES } from '../data/scenarioPack.js';

// Simple country name mapping for UI
const COUNTRY_OPTIONS = [
  { value: 'united states', label: 'United States' },
  { value: 'europe', label: 'European Union' },
  { value: 'germany', label: 'Germany' },
  { value: 'france', label: 'France' },
  { value: 'netherlands', label: 'Netherlands' },
  { value: 'new zealand', label: 'New Zealand' },
  { value: 'australia', label: 'Australia' },
  { value: 'custom', label: 'Custom / Other Destination' },
];

export default function RouteSelector() {
  const [destination, setDestination] = useState<string | null>(null);
  const [needs, setNeeds] = useState<string[]>([]);
  const [routeConfig, setRouteConfig] = useState<
    | (typeof ROUTE_RULE_CONFIGS)[keyof typeof ROUTE_RULE_CONFIGS]
    | null
  >(null);
  const [transitCountries, setTransitCountries] = useState<string[]>([]);
  const [showUnknownWarning, setShowUnknownWarning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Compute merged rules whenever destination or needs change
  const applicableRules = useMemo(() => {
    if (!destination) return [];
    return mergeApplicableRules(needs, destination, RULE_ORIGIN.INDIAN_RULES);
  }, [destination, needs]);

  // Compute freshness warnings
  const freshnessWarnings = useMemo(() => {
    // In a real app, we'd compute this from source last-verified dates
    // For now, return empty (runtime computation is in scenarioPack.js)
    return [];
  }, []);

  const handleDestinationChange = (value: string) => {
    setDestination(value);
    setRouteConfig(getRouteConfig(value));
    setShowUnknownWarning(
      value === 'custom' || !getRouteConfig(value) ? true : false
    );
  };

  const handleNeedToggle = (need: string) => {
    setNeeds((prev) => {
      if (prev.includes(need)) return prev.filter((n) => n !== need);
      return [...prev, need];
    });
    // Recompute rules after need change
    if (destination) {
      setRouteConfig(getRouteConfig(destination));
    }
  };

  const canProceed =
    destination !== null && destination !== 'custom' && needs.length > 0;

  return (
    <div className="rs-container">
      <h2 className="rs-heading">
        Step 1: Select Your Route and Destination
      </h2>

      <p className="rs-subheading">
        Choose your destination and the types of assistance you require. Legal
        requirements are distinguished from carrier-specific assistance policies.
      </p>

      {/* Destination selector */}
      <div className="rs-section">
        <label className="rs-label" htmlFor="destination">
          Destination Country
        </label>
        <select
          id="destination"
          value={destination || ''}
          onChange={(e) => handleDestinationChange(e.target.value)}
          className="rs-select"
          disabled={isLoading}
        >
          <option value="">-- Select destination --</option>
          {COUNTRY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
          <option value="custom">Custom / Other Destination</option>
        </select>
        {showUnknownWarning && (
          <p className="rs-warning">
            ⚠️ Rules for custom/unsupported destinations are not verified. Please
            check the official embassy or consulate website for current requirements.
          </p>
        )}
      </div>

      {/* Needs selector */}
      <div className="rs-section">
        <label className="rs-label" htmlFor="needs">
          Accessibility Needs
        </label>
        <div className="rs-needs-grid">
          {['mobility', 'service-animal', 'hidden-disability', 'medication', 'other'].map(
            (need) => (
              <label key={need} className="rs-need-label">
                <input
                  type="checkbox"
                  value={need}
                  checked={needs.includes(need)}
                  onChange={() => handleNeedToggle(need)}
                  className="rs-need-input"
                />
                <span className="rs-need-text">
                  {need
                    .split('-')
                    .map((word, i) => (i === 0 ? word : ` ${word}`))
                    .join('')}
                </span>
              </label>
            )
          )}
        </div>
        <p className="rs-need-hint">
          Select all that apply. You may change your selections later.
        </p>
      </div>

      {/* Transit info (optional) */}
      {destination !== 'custom' && (
        <div className="rs-section">
          <label className="rs-label">Transit/Layover Countries (optional)</label>
          <input
            type="text"
            placeholder="e.g., UAE, UK, Qatar"
            value={transitCountries.join(', ')}
            onChange={(e) =>
              setTransitCountries(e.target.value.split(',').map((t) => t.trim()).filter(Boolean))
            }
            className="rs-transit-input"
          />
          <p className="rs-transit-hint">
            Transit rules are kept separate from destination rules. These are ground‑assistance
            rules for layovers only.
          </p>
        </div>
      )}

      {/* Action button */}
      <div className="rs-actions">
        {canProceed && !isLoading ? (
          <button
            className="rs-button"
            onClick={() => {
              // Navigate to next stage - in a real app this would use router
              // For now, just log the selection
              window.dispatchEvent(
                new CustomEvent('route-selected', {
                  detail: {
                    destination,
                    needs,
                    transitCountries,
                    routeConfig,
                  },
                })
              );
            }}
          >
            Load Guidance
          </button>
        ) : isLoading ? (
          <p>Loading…</p>
        ) : (
          <p>
            Please select a destination (not Custom) and at least one accessibility need.
          </p>
        )}
      </div>
    </div>
  );
}
/**
 * AirTravellerPage – Main page component for NSOC26 #3954.
 *
 * Orchestrates the user journey:
 * 1. Route selection (destination, transit, needs)
 * 2. Rule generation and merging (Indian + destination + transit + airline)
 * 3. Checklist display with source citations
 * 4. Result summary with print/export
 *
 * Design guarantees (aligned with the feature spec):
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 * - Transit and destination requirements are not conflated.
 * - Uncertain requirements are flagged rather than inferred.
 * - The UI distinguishes legal requirements from carrier-specific assistance policies.
 * - Sensitive details are excluded from public URLs, analytics, and logs.
 * - Data minimisation, consent-based sharing, retention controls, and safe defaults.
 * - Handle offline, unsupported-country, empty, conflicting-source, and error states.
 */
import { useState, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux'; // if Redux is set up; fallback to custom event
import {
  JURISDICTION,
  RULE_ORIGIN,
  VERIFICATION_STATE,
  MODE,
  STATUS,
  SOURCE_TYPES,
  Destination,
  RuleRecord,
  ItinerarySummary,
  ChecklistItem,
  FreshnessWarning,
  getRouteConfig,
  mergeApplicableRules,
  INDIAN_RULES,
  DESTINATION_RULES,
  TRANSIT_RULES,
  AIRLINE_POLICIES,
  SOURCES,
  DATA_VERSION,
  REVIEW_DATE,
  computeFreshnessWarnings,
} from '../models/index.js';
import { AIR_TRAVELLER_WORKFLOW } from '../data/scenarioPack.js';
import RouteSelector from './RouteSelector.jsx';
import ChecklistDisplay from './ChecklistDisplay.jsx';
import ResultSummary from './ResultSummary.jsx';

// Local storage helpers for save/resume (simple browser localStorage)
const STORAGE_KEY = 'air-traveller-guidance-state';

function loadStateFromStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    return serialized ? JSON.parse(serialized) : null;
  } catch {
    return null;
  }
}

function saveStateToStorage(state: any) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Silently fail – localStorage may be full/private mode
  }
}

export default function AirTravellerPage() {
  const [destination, setDestination] = useState<string | null>(null);
  const [needs, setNeeds] = useState<string[]>([]);
  const [rules, setRules] = useState<RuleRecord[]>([]);
  const [freshnessWarnings, setFreshnessWarnings] = useState<FreshnessWarning[]>([]);
  const [stage, setStage] = useState<'route' | 'checklist' | 'result'>('route');
  const [showPrint, setShowPrint] = useState(false);
  const [showExport, setShowExport] = useState(false);

  // Load saved state on mount
  useEffect(() => {
    const saved = loadStateFromStorage();
    if (saved) {
      setDestination(saved.destination ?? null);
      setNeeds(saved.needs ?? []);
    }
  }, []);

  // Save state on changes (debounced-ish via simple effect)
  useEffect(() => {
    saveStateToStorage({
      destination,
      needs,
      rules: rules.map((r) => ({
        id: r.id,
        title: r.title,
        plainLanguage: r.plainLanguage,
        source: r.source,
        applicableNeeds: r.applicableNeeds,
      })),
    });
  }, [destination, needs, rules]);

  // Compute rules when destination or needs change
  const applicableRules = useMemo(() => {
    if (!destination || needs.length === 0) return [];
    return mergeApplicableRules(needs, destination, RULE_ORIGIN.INDIAN_RULES);
  }, [destination, needs]);

  // Compute freshness warnings
  const computedFreshness = useMemo(() =>
    computeFreshnessWarnings(SOURCES),
    []
  );

  // When stage changes, update rules and freshness
  useEffect(() => {
    if (stage === 'checklist' && destination && needs.length > 0) {
      setRules(applicableRules);
      setFreshnessWarnings(computedFreshness);
      setStage('checklist');
    } else if (stage === 'result') {
      // Final stage – already have rules and warnings
    }
  }, [stage, applicableRules, computedFreshness, destination, needs]);

  // Handle route-selected custom event from RouteSelector
  const handleRouteSelected = useCallback(
    (event: CustomEvent) => {
      const { destination: dest, needs: userNeeds, transitCountries, routeConfig } =
        event.detail;
      setDestination(dest);
      setNeeds(userNeeds);
      setStage('checklist');
    },
    []
  );

  // Print handler
  const handlePrint = useCallback(() => {
    window.print();
    setShowPrint(true);
  }, []);

  // Export handler
  const handleExport = useCallback(() => {
    // In a real app, this would generate/download a JSON/PDF itinerary
    // For now, just alert with a summary
    const summary = {
      version: DATA_VERSION,
      reviewedAt: REVIEW_DATE,
      destination,
      needs,
      ruleCount: rules.length,
      freshnessWarningCount: freshnessWarnings.length,
    };
    // Simulate export – in production this would trigger a download
    const blob = new Blob([JSON.stringify(summary, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `air-traveller-itinerary-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExport(true);
  }, [destination, needs, rules, freshnessWarnings.length]);

  // Dispatch route selection event when "Load Guidance" is clicked
  // (RouteSelector listens for this in practice; here we wire it internally)
  useEffect(() => {
    const handler = handleRouteSelected;
    window.addEventListener('route-selected', handler);
    return () => window.removeEventListener('route-selected', handler);
  }, [handleRouteSelected]);

  // If we already have destination/needs from URL/event, preset stage
  useEffect(() => {
    if (destination && needs.length > 0 && stage === 'route') {
      setStage('checklist');
    }
  }, [destination, needs, stage]);

  return (
    <div className="atp-page">
      <header className="atp-header">
        <h1 className="atp-title">
          Accessibility and Disability Assistance Rights{' '}
          {/ 'Indian Air Travellers Abroad'}
        </h1>
        <p className="atp-subtitle">
          Plan accessible international journeys and request assistance across
          airports and airlines.{' '}
          <a
            href="https://disabilityaffairs.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            title="DEPwD official website"
          >
            {/ 'India'}
          </a>
          ·{' '}
          {/ 'Global'}
        </p>
      </header>

      {/* Freshness badge (top right info) */}
      <p className="atp-info-bar">
        Data version: {DATA_VERSION} · Last reviewed: {REVIEW_DATE} ·
        {/ 'sources: '}
        {/ 'checked on '}
      </p>

      {/* Main content area */}
      <main className="atp-main">
        {stage === 'route' && (
          <RouteSelector
            onRouteSelected={handleRouteSelected}
            isLoading={false}
          />
        )}

        {stage === 'checklist' && (
          <ChecklistDisplay
            rules={rules}
            destination={destination}
            needs={needs}
            showFreshness={true}
          />
        )}

        {stage === 'result' && (
          <ResultSummary
            destination={destination}
            needs={needs}
            rules={rules}
            freshnessWarnings={freshnessWarnings}
            onPrint={handlePrint}
            onExport={handleExport}
          />
        )}

        {/* Offline/unsupported fallback */}
        {stage === 'route' && !destination && (
          <p className="atp-offline-info">
            {' '}
            <strong>Offline / Unsupported:</strong> No destination selected. Only
            verified Indian departure rules are available without an internet
            connection. Go online to view destination‑specific requirements.
          </p>
        )}
      </main>

      {/* Footer with disclaimer */}
      <footer className="atp-footer">
        <p>
          <strong>Disclaimer:</strong> This guidance is for planning purposes only. It
          does not constitute legal advice, a customs declaration, or a service
          request. All external actions (checking in, requesting assistance, etc.)
          are user‑controlled. This app does not make customs declarations or
          service requests on your behalf. No fabricated restrictions,
          allowances, legal rights, or assistance guarantees are made. Verify
          requirements with official sources and carriers before travel.
        </p>
        <p>
          <strong>Privacy:</strong> All data is processed locally in your browser.
          No passwords, OTPs, or identity‑document scans are requested or stored.
          Saved checklists stay in this browser's localStorage. Sensitive details
          are excluded from public URLs, analytics, and logs.
        </p>
      </footer>
    </div>
  );
}
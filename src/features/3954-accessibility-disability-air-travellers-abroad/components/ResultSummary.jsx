/**
 * ResultSummary component for NSOC26 #3954.
 *
 * Displays the final guidance summary after route selection and need selection,
 * including:
 * - Summary of selected route and destination
 * - Generated checklists with source citations
 * - Freshness warnings
 * - Print and export options
 * - Disclaimer about no fabricated rights/guarantees
 *
 * Design guarantees:
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 * - External actions remain user-controlled and link to official destinations.
 * - Printable checklists and exportable itineraries are supported.
 * - Low-bandwidth access (print-friendly mode, no heavy images).
 * - Sensitive details excluded from public URLs, analytics, and logs.
 */
import { useMemo } from 'react';
import { STATUS, MODE, DATA_VERSION, REVIEW_DATE } from '../data/scenarioPack.js';
import { RuleRecord, VERIFICATION_STATE } from '../models/index.js';

/**
 * Renders a single itinerary segment for the printed/exported summary.
 */
function ItinerarySegmentDisplay({
  phase,
  travelLeg,
  keyRequirements,
}: {
  phase: string;
  travelLeg: string;
  keyRequirements: string[];
}) {
  return (
    <div className="is-segment">
      <h3 className="is-phase">{phase}</h3>
      <p className="is-leg">{travelLeg}</p>
      <ul className="is-requirements">
        {keyRequirements.map((req) => (
          <li key={req} className="is-requirement-item">
            {req}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Main ResultSummary component.
 *
 * Shows the final guidance after the user has selected their route and needs.
 * Includes print and export functionality, freshness warnings, and disclaimers.
 */
export default function ResultSummary({
  destination,
  needs,
  rules,
  freshnessWarnings,
  onPrint,
  onExport,
}: {
  destination: string | null;
  needs: string[];
  rules: RuleRecord[];
  freshnessWarnings: Array<{
    sourceId: string;
    daysSinceLastVerified: number;
    message: string;
  }>;
  onPrint: () => void;
  onExport: () => void;
}) {
  // Build itinerary segments from rules (simplified: group by need category)
  const itinerarySegments = useMemo(() => {
    const segments: Array<{
      phase: string;
      travelLeg: string;
      keyRequirements: string[];
    }> = [];

    // Group rules by their applicable need to create segments
    const needGroups = rules.reduce<
      Record<string, { phase: string; travelLeg: string; requirements: string[] }>
    >((acc, rule) => {
      rule.applicableNeeds.forEach((need) => {
        const label = need
          .split('-')
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        if (!acc[need]) {
          acc[need] = {
            phase: '',
            travelLeg: destination
              ? `India → ${destination === 'custom' ? 'Custom destination' : destination}`
              : 'India',
            requirements: [],
          };
        }
        acc[need].requirements.push(rule.plainLanguage);
      });
      return acc;
    }, {});

    // Build segments from need groups
    Object.entries(needGroups).forEach(([need, data]) => {
      segments.push({
        phase: ` assistance for ${need}`,
        travelLeg: data.travelLeg,
        keyRequirements: data.requirements,
      });
    });

    return segments;
  }, [rules, destination]);

  return (
    <div className="rs-results-container">
      <h2 className="rs-results-heading">
        Your Accessibility Guidance Summary
      </h2>

      {/* Route summary */}
      <div className="rs-route-summary">
        <p>
          <strong>Route:</strong> {' '}
          {destination === 'custom'
            ? 'India → Custom destination (only Indian departure rules shown)'
            : destination === 'europe'
            ? 'India → European Union'
            : `India → ${destination}`
          }
        </p>
        <p>
          <strong>Accessibility needs:</strong> {' '}
          {needs.length > 0
            ? needs.map(
                (need) =>
                  `<span className="rs-need-chip">${need
                    .split('-')
                    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                    .join(' ')}</span>`
              ).join(' ')
            : 'None selected'}
        </p>
      </div>

      {/* Checklist section */}
      <div className="rs-checklist-section">
        <h3 className="rs-checklist-title">Checklist</h3>
        {rules.length === 0 && (
          <p className="rs-empty">
            No rules match the selected needs. Please review your selections.
          </p>
        )}
        <ul className="rs-checklist-list">
          {rules.map((rule, index) => (
            <li key={rule.id} className="rs-checklist-item">
              <label className="rs-checklist-label">
                <input
                  type="checkbox"
                  readOnly
                  className="rs-checklist-input"
                />
                <span className="rs-checklist-text">
                  {rule.plainLanguage}
                </span>
                <span className="rs-checklist-source">
                  {rule.source.url}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      {/* Freshness warnings */}
      {freshnessWarnings.length > 0 && (
        <div className="rs-freshness">
          <p>
            <strong>Freshness warnings:</strong> {freshnessWarnings.length} source{'s'}
            {' are' + (freshnessWarnings.length > 1 ? ' are' : ' is')} beyond their
            verification threshold. Review before travel.
          </p>
          <ul>
            {freshnessWarnings.map((w, i) => (
              <li key={i}>
                {w.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Itinerary summary */}
      {itinerarySegments.length > 0 && (
        <div className="rs-itinerary-section">
          <h3 className="rs-itinerary-title">Itinerary Summary</h3>
          <p className="rs-itinerary-route">
            {itinerarySegments.map((seg, i) => (
              <div key={i} className="rs-itinerary-segment">
                <strong>{seg.phase}</strong>: {seg.travelLeg}{' '}
                {seg.keyRequirements.length > 0 ? (
                  <span className="rs-itinerary-keys">
                    {seg.keyRequirements.map(
                      (k) => `<span>• ${k}</span>`
                    )}
                  </span>
                ) : null}
              </div>
            ))}
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="rs-actions">
        <button
          className="rs-print-button"
          onClick={onPrint}
          aria-label="Print checklist and itinerary"
        >
          Print checklist and itinerary
        </button>
        <button
          className="rs-export-button"
          onClick={onExport}
          aria-label="Export itinerary as JSON/PDF"
        >
          Export itinerary as JSON/PDF
        </button>
        <button
          className="rs-new-journey-button"
          onClick={() => window.dispatchEvent(new CustomEvent('new-journey'))}
          aria-label="Start a new journey"
        >
          Start a new journey
        </button>
      </div>

      {/* Disclaimer */}
      <p className="rs-disclaimer">
        <strong>Disclaimer:</strong> This guidance is for planning purposes only. It
        does not constitute legal advice, a customs declaration, or a service request.
        All external actions (checking in, requesting assistance, etc.) are
        user‑controlled. This app does not make customs declarations or service
        requests on your behalf. Verify requirements with official sources and
        carriers before travel. No fabricated restrictions, allowances, legal
        rights, or assistance guarantees are made.
      </p>
    </div>
  );
}
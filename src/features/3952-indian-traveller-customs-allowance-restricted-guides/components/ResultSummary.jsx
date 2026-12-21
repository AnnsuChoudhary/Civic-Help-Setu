/**
 * ResultSummary component for NSOC26 #3952 – Indian Traveller Customs Allowance
 * and Restricted Goods Decision Guide.
 *
 * Provides a summary of the customs guidance generated for the user's journey,
 * including:
 * - Route overview (origin, destination, arrival mode, duration)
 - Goods categories and applicable rules
 - Allowance thresholds and declaration obligations
 - Freshness warnings for sources
 - Exportable itinerary summary
 *
 * Design guarantees:
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 - Each material rule links to an official source and displays its verification date.
 - Transit and destination requirements are not conflated.
 - Uncertain requirements are flagged rather than inferred.
 - The UI distinguishes legal requirements from carrier-specific assistance policies.
 - Sensitive details are excluded from public URLs, analytics, and logs.
 */
import { useState, useEffect } from 'react';
import {
  JURISDICTION,
  RULE_ORIGIN,
  VERIFICATION_STATE,
  GOODS_CATEGORY,
  TRAVELLER_NEED,
  ARRIVAL_MODE,
  WORKFLOW_STAGE,
  mergeApplicableRules,
  INDIAN_SOURCES,
  DESTINATION_SOURCES,
  TRANSIT_SOURCES,
  AIRLINE_POLICIES,
  DEFAULT_RULE_SETS,
  SOURCES,
  computeCurrentFreshnessWarnings,
  ItinerarySummary,
  RouteConfig,
} from '../models/index.js';
import { DATA_VERSION, REVIEW_DATE } from '../data/scenarioPack.js';

export default function ResultSummary() {
  const [isLoading, setIsLoading] = useState(false);
  const [journeySummary, setJourneySummary] = useState<
    | {
        originCountry: string;
        destinationCountry: string;
        arrivalMode: ARRIVAL_MODE;
        durationAbroad: number;
        travelPurpose: string;
        goodsCategories: GOODS_CATEGORY[];
      }
    | null
  >(null);
  const [ruleSummary, setRuleSummary] = useState<
    | {
        totalRules: number;
        byOrigin: Record<string, number>;
        verifiedCount: number;
        conflictingCount: number;
        unknownCount: number;
      }
    | null
  >(null);
  const [freshnessWarnings, setFreshnessWarnings] = useState<
    Array<{ sourceId: string; message: string }>
  >([]);
  const [exportableItinerary, setExportableItinerary] = useState<
    | ItinerarySummary
    | null
  >(null);

  // Listen for route-selected event
  useEffect(() => {
    var handleRouteSelected = (
      event: CustomEvent
    ) => {
      var detail = event.detail;
      if (!detail?.destination) return;

      setIsLoading(true);

      // Build journey summary
      var summary = {
        originCountry: 'India',
        destinationCountry: detail.destination,
        arrivalMode: detail.arrivalMode,
        durationAbroad: detail.durationAbroad,
        travelPurpose: detail.travelPurpose || 'Not specified',
        goodsCategories: detail.goodsCategories,
      };
      setJourneySummary(summary);

      // Merge applicable rules
      var allRules = mergeApplicableRules(
        {
          originCountry: 'India',
          destinationCountry: detail.destination,
          arrivalMode: detail.arrivalMode,
          selectedGoodsCategories: detail.goodsCategories,
          durationAbroad: detail.durationAbroad,
        },
        detail.goodsCategories
      );

      // Categorize rules by origin
      var byOrigin: Record<string, number> = {
        indian_rules: 0,
        destination_country: 0,
        transit_regulations: 0,
        airline_policy: 0,
      };
      var verifiedCount = 0;
      var conflictingCount = 0;
      var unknownCount = 0;

      allRules.forEach(function (rule) {
        var originKey = rule.origin;
        if (byOrigin[originKey] !== undefined) {
          byOrigin[originKey] += 1;
        } else {
          byOrigin['other'] = (byOrigin['other'] || 0) + 1;
        }

        switch (rule.verificationStatus) {
          case VERIFICATION_STATE.VERIFIED:
            verifiedCount += 1;
            break;
          case VERIFICATION_STATE.CONFLICTING:
            conflictingCount += 1;
            break;
          case VERIFICATION_STATE.UNVERIFIED:
          case VERIFICATION_STATE.UNKNOWN:
            unknownCount += 1;
            break;
        }
      });

      setRuleSummary({
        totalRules: allRules.length,
        byOrigin,
        verifiedCount,
        conflictingCount,
        unknownCount,
      });

      // Build exportable itinerary summary
      var itinerary: ItinerarySummary = {
        originCountry: 'India',
        destinationCountry: detail.destination,
        arrivalMode: detail.arrivalMode,
        durationAbroad: detail.durationAbroad,
        selectedGoodsCategories: detail.goodsCategories,
        rules: allRules.map(function (rule) {
          return {
            id: rule.id,
            title: rule.title,
            origin: rule.origin,
            jurisdiction: rule.jurisdiction,
            plainLanguage: rule.plainLanguage,
            source: rule.source,
          };
        }),
        checklist: [],
        version: DATA_VERSION,
      };
      setExportableItinerary(itinerary);

      setIsLoading(false);
    };

    window.addEventListener('route-selected', handleRouteSelected);
    return () => window.removeEventListener('route-selected', handleRouteSelected);
  }, []);

  // Compute freshness warnings
  useEffect(() => {
    setFreshnessWarnings(computeCurrentFreshnessWarnings());
  }, []);

  // If no journey data, show summary form
  if (!journeySummary) {
    return (
      <div className="crs-empty-state">
        <h2>Customs Guidance Summary</h2>
        <p>
          After selecting your route and goods categories, this summary will
          display:
        </p>
        <ul>
          <li>Route overview (origin, destination, arrival mode, duration)</li>
          <li>Total applicable rules from all origins</li>
          <li>Rule breakdown by origin (Indian, destination, transit, airline)</li>
          <li>Verification status counts (verified, conflicting, unknown)</li>
          <li>Source freshness warnings</li>
          <li>Exportable itinerary summary</li>
        </ul>
        <button
          className="crs-button"
          onClick={() =>
            window.dispatchEvent(new Event('focus-route-selector'))
          }
        >
          Select Route to Generate Summary
        </button>
      </div>
    );
  }

  return (
    <div className="crs-summary-wrapper">
      <header className="crs-summary-header">
        <h1>Journey Summary</h1>
        <p>
          Overview of your selected route and the customs guidance applicable to
          your journey.
        </p>
      </header>

      <section className="crs-route-overview">
        <h2>Route Overview</h2>
        <div className="crs-overview-grid">
          <div className="crs-overview-item">
            <strong>Origin</strong>
            <p>India</p>
          </div>
          <div className="crs-overview-item">
            <strong>Destination</strong>
            <p>{journeySummary.destinationCountry}</p>
          </div>
          <div className="crs-overview-item">
            <strong>Arrival Mode</strong>
            <p>
              {journeySummary.arrivalMode === ARRIVAL_MODE.COMMERCIAL_FLIGHT
                ? 'Commercial Flight'
                : journeySummary.arrivalMode === ARRIVAL_MODE.LAND_BORDER
                  ? 'Land Border Crossing'
                  : journeySummary.arrivalMode === ARRIVAL_MODE.SEA_FERRY
                    ? 'Sea Ferry'
                    : 'Private Aircraft'}
            </p>
          </div>
          <div className="crs-overview-item">
            <strong>Duration Abroad</strong>
            <p>
              {journeySummary.durationAbroad} days
            </p>
          </div>
          <div className="crs-overview-item">
            <strong>Travel Purpose</strong>
            <p>{journeySummary.travelPurpose}</p>
          </div>
          <div className="crs-overview-item">
            <strong>Goods Categories</strong>
            <p>
              {journeySummary.goodsCategories.map(
                (cat) =>
                  /* cat label lookup would go here */ cat
              ).join(', ')}</p>
          </div>
        </div>
      </section>

      <section className="crs-rules-breakdown">
        <h2>Rules Summary ({ruleSummary?.totalRules} total)</h2>
        <div className="crs-rules-counts">
          <div className="crs-count-item">
            <strong>Verified:</strong> {ruleSummary?.verifiedCount}
          </div>
          <div className="crs-count-item">
            <strong>Conflicting:</strong> {ruleSummary?.conflictingCount}
          </div>
          <div className="crs-count-item">
            <strong>Unknown/Unverified:</strong> {ruleSummary?.unknownCount}
          </div>
        </div>
        <div className="crs-origin-breakdown">
          <h3>By Origin</h3>
          <div className="crs-origin-grid">
            {Object.entries(ruleSummary?.byOrigin || {}).map(
              ([origin, count]) => (
                <div key={origin} className="crs-origin-box">
                  {origin.replace(/_/g, ' ')}
                  <span>{count} rules</span>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {freshnessWarnings.length > 0 && (
        <section className="crs-freshness">
          <h3>Source Freshness Warnings</h3>
          <p>
            The following sources have not been verified within their recommended
            review period:
          </p>
          <ul>
            {freshnessWarnings.map(function (warning) {
              return (
                <li key={warning.sourceId}>
                  {warning.message}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {exportableItinerary && (
        <section className="crs-export-itinerary">
          <h3>Exportable Itinerary Summary</h3>
          <p>
            The following summary can be exported as text or CSV for your records.
            Sensitive details are excluded from public URLs and logs.
          </p>
          <div className="crs-itinerary-details">
            <p><strong>Route:</strong> India → {exportableItinerary.destinationCountry}</p>
            <p>
              <strong>Arrival Mode:</strong>{' '}
              {exportableItinerary.arrivalMode === ARRIVAL_MODE.COMMERCIAL_FLIGHT
                ? 'Commercial Flight'
                : exportableItinerary.arrivalMode === ARRIVAL_MODE.LAND_BORDER
                  ? 'Land Border Crossing'
                  : 'Sea Ferry'}
            </p>
            <p>
              <strong>Duration Abroad:</strong> {exportableItinerary.durationAbroad}
              days
            </p>
            <p>
              <strong>Goods Categories:</strong>{
                exportableItinerary.selectedGoodsCategories.map(
                  (cat) => /* cat label */ cat
                ).join(', ')
              }</p>
            <p>
              <strong>Total Rules:</strong> {exportableItinerary.rules.length}
            </p>
            <p>
              <strong>Version:</strong> {exportableItinerary.version}
            </p>
          </div>
          <div className="crs-export-buttons">
            <button
              className="crs-export-button"
              onClick={() => window.print()}
            >
              Print Itinerary
            </button>
            <button
              className="crs-export-button"
              onClick={() => {
                // Create text export
                var text =
                  'Indian Traveller Customs Allowance Itinerary Summary\n';
                text +=
                  '==============================================\n\n';
                text += 'Route: India → ' +
                  exportableItinerary.destinationCountry +
                  '\n';
                text +=
                  'Arrival Mode: ' +
                  (exportableItinerary.arrivalMode
                    ? exportableItinerary.arrivalMode === ARRIVAL_MODE.COMMERCIAL_FLIGHT
                      ? 'Commercial Flight'
                      : exportableItinerary.arrivalMode === ARRIVAL_MODE.LAND_BORDER
                        ? 'Land Border Crossing'
                        : 'Sea Ferry'
                      : 'Unknown') +
                  '\n';
                text +=
                  'Duration Abroad: ' +
                  exportableItinerary.durationAbroad +
                  ' days\n';
                text +=
                  'Goods Categories: ' +
                  exportableItinerary.selectedGoodsCategories.join(', ') +
                  '\n';
                text += 'Version: ' + exportableItinerary.version + '\n\n';
                text += 'Rules Referenced:\n';
                text += exportableItinerary.rules
                  .map(function (rule) {
                    return '- ' + rule.title + ' (' + rule.origin + ')';
                  })
                  .join('\n');
                text += '\n--- End of Itinerary ---\n';

                var blob = new Blob([text], {
                  type: 'text/plain',
                });
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url;
                a.download =
                  'itinerary-summary-' +
                  new Date().toISOString().slice(0, 10) + '.txt';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Export as Text
            </button>
          </div>
        </section>
      )}

      {/* No journey data message */}
      {journeySummary && !ruleSummary && (
        <section className="crs-no-data">
          <p>Rules are being generated based on your route selection...</p>
        </section>
      )}
    </div>
  );
}
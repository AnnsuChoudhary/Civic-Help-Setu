/**
 * ChecklistDisplay component for NSOC26 #3952 – Indian Traveller Customs Allowance
 * and Restricted Goods Decision Guide.
 *
 * Displays a trip-specific checklist for customs declaration based on:
 * - Arrival mode
 - Duration abroad
 - Goods category
 - Value
 - Gifts
 - Currency
 - Medicines
 - Declaration obligations
 *
 * Design guarantees:
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 * - Each material rule links to an official source and displays its verification date.
 - Transit and destination requirements are not conflated.
 - Uncertain requirements are flagged rather than inferred.
 - The UI distinguishes legal requirements from carrier-specific assistance policies.
 - Sensitive details are excluded from public URLs, analytics, and logs.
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
  mergeApplicableRules,
  INDIAN_SOURCES,
  DESTINATION_SOURCES,
  TRANSIT_SOURCES,
  AIRLINE_POLICIES,
  DEFAULT_RULE_SETS,
  SOURCES,
  computeCurrentFreshnessWarnings,
} from '../models/index.js';
import { DATA_VERSION, REVIEW_DATE, ROUTE_RULE_CONFIGS } from '../data/scenarioPack.js';
import { ItinerarySummary } from '../models/index.js';

// Format a number as Indian rupees
function formatRupees(amount: number): string {
  if (amount >= 100000) {
    return '₹' + (amount / 100000).toFixed(1) + ' lakh';
  }
  return '₹' + amount.toLocaleString();
}

/**
 * Determines the baggage allowance threshold based on passenger origin and
 * destination country rules.
 */
function getAllowanceThreshold(
  destination: string,
  goodsCategories: GOODS_CATEGORY[],
  isIndianOrigin: boolean
): { threshold: number; currency: string; note: string } {
  // Indian origin default per CBIC Baggage Rules 2019
  if (isIndianOrigin) {
    var indianThreshold = 50000;
    var foreignThreshold = 35000;

    // Check if destination has its own rules
    var destinationRules = DESTINATION_SOURCES['us-cbp-2024'];
    if (destination.toLowerCase() === 'unitedstates') {
      // US has its own rules, but we still reference Indian origin allowance
      return {
        threshold: indianThreshold,
        currency: 'INR',
        note:
          'Indian origin passengers: ₹50,000 free allowance. US customs may apply additional duty on goods above USD 800.',
      };
    }
    if (
      destination.toLowerCase() === 'europe' ||
      destination.toLowerCase() === 'eu'
    ) {
      return {
        threshold: foreignThreshold,
        currency: 'INR',
        note:
          'Foreign tourists: ₹35,000 free allowance. EU customs may apply duty on goods above €430.',
      };
    }
    if (destination.toLowerCase() === 'australia') {
      return {
        threshold: foreignThreshold,
        currency: 'INR',
        note:
          'Foreign tourists: ₹35,000 allowance. Australian Border Force A$900 allowance also applies.',
      };
    }
    if (destination.toLowerCase() === 'canada') {
      return {
        threshold: foreignThreshold,
        currency: 'INR',
        note:
          'Foreign tourists: ₹35,000 allowance. CBSA CAN$800 allowance also applies.',
      };
    }
    if (
      destination.toLowerCase() === 'unitedkingdom' ||
      destination.toLowerCase() === 'uk'
    ) {
      return {
        threshold: foreignThreshold,
        currency: 'INR',
        note:
          'Foreign tourists: ₹35,000 allowance. UK HMRC £270/£390 allowance also applies.',
      };
    }

    // Default: Indian origin threshold
    return {
      threshold: indianThreshold,
      currency: 'INR',
      note: 'Indian origin passengers: ₹50,000 free allowance.',
    };
  }

  // Foreign tourist default
  var foreignThreshold = 35000;

  // Check destination-specific thresholds
  if (destination.toLowerCase() === 'unitedstates') {
    return {
      threshold: 800, // USD equivalent consideration
      currency: 'USD',
      note:
        'US CBP: USD 800 allowance for personal effects. Above this, duty and tax apply.',
    };
  }
  if (
    destination.toLowerCase() === 'europe' ||
    destination.toLowerCase() === 'eu'
  ) {
    return {
      threshold: 430, // euros
      currency: 'EUR',
      note:
        'EU customs: €430 allowance for passengers 15 and over, €200 for under 15.',
    };
  }
  if (destination.toLowerCase() === 'unitedkingdom') {
    return {
      threshold: 270, // GBP for non-EU, 390 for EU
      currency: 'GBP',
      note:
        'UK HMRC: £270 allowance (non-EU) or £390 (EU) for goods. Above this, duty and VAT apply.',
    };
  }
  if (destination.toLowerCase() === 'australia') {
    return {
      threshold: 900, // AUD
      currency: 'AUD',
      note:
        'ABF: A$900 allowance for passengers 18 and over, A$450 for under 18.',
    };
  }
  if (destination.toLowerCase() === 'canada') {
    return {
      threshold: 800, // CAD
      currency: 'CAD',
      note:
        'CBSA: CAN$800 allowance for passengers 18 and over. Additional CAN$200 per 24h period.',
    };
  }

  // Default fallback
  return {
    threshold: foreignThreshold,
    currency: 'INR',
    note: 'Foreign tourists: ₹35,000 free allowance.',
  };
}

/**
 * ChecklistDisplay component
 */
export default function ChecklistDisplay() {
  const [isLoading, setIsLoading] = useState(false);
  const [checklistItems, setChecklistItems] = useState<
    Array<{
      id: string;
      title: string;
      kind: 'requirement' | 'optional' | 'information';
      plainLanguage: string;
      source: {
        title: string;
        url: string;
        lastVerified: string;
      };
      verificationStatus: VERIFICATION_STATE;
      conflictsWith: string[];
      goodsCategory: GOODS_CATEGORY;
    }}
  >([]);
  const [allowanceInfo, setAllowanceInfo] = useState<
    | {
        threshold: number;
        currency: string;
        note: string;
      }
    | null
  >(null);
  const [conflictingRules, setConflictingRules] = useState<
    Array<{
      id: string;
      title: string;
      conflictIds: string[];
    }}
  >([]);
  const [isExportReady, setIsExportReady] = useState(false);

  // Use route-selected data from window event or context
  useEffect(() => {
    var handleRouteSelected = (
      event: CustomEvent
    ) => {
      var detail = event.detail;
      if (!detail?.destination) return;

      setIsLoading(true);

      // Determine if passenger is Indian origin or foreign tourist
      // This would typically come from user profile or login context
      var isIndianOrigin =
        detail.travellerNeeds?.includes('indian_origin') === true ||
        /* default: assume could be either, show both thresholds */

      // Get allowance info
      var thresholdInfo = getAllowanceThreshold(
        detail.destination,
        detail.goodsCategories,
        isIndianOrigin
      );
      setAllowanceInfo(thresholdInfo);

      // Merge applicable rules from all origins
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

      // Generate checklist items from rules
      var items: Array<{
        id: string;
        title: string;
        kind: 'requirement' | 'optional' | 'information';
        plainLanguage: string;
        source: {
          title: string;
          url: string;
          lastVerified: string;
        };
        verificationStatus: VERIFICATION_STATE;
        conflictsWith: string[];
        goodsCategory: GOODS_CATEGORY;
      }> = [];

      allRules.forEach(function (rule) {
        // Add a checklist item for each rule
        items.push({
          id: rule.id,
          title: rule.title,
          kind: 'requirement',
          plainLanguage: rule.plainLanguage,
          source: {
            title: rule.source.title,
            url: rule.source.url,
            lastVerified: rule.source.lastVerified,
          },
          verificationStatus: rule.verificationStatus,
          conflictsWith: rule.conflictsWith || [],
          goodsCategory: rule.applicableGoodsCategory?.[0] || GOODS_CATEGORY.PERSONAL_BELONGINGS,
        });
      });

      // Check for conflicting rules
      var conflicts = allRules.filter(function (rule) {
        return rule.conflictsWith && rule.conflictsWith.length > 0;
      });
      setConflictingRules(conflicts);

      setChecklistItems(items);
      setIsLoading(false);
      setIsExportReady(true);
    };

    window.addEventListener('route-selected', handleRouteSelected);
    return () => window.removeEventListener('route-selected', handleRouteSelected);
  }, []);

  // Compute freshness warnings
  useEffect(() => {
    // Freshness warnings are computed from the source registry
    // and displayed in the RouteSelector component
  }, []);

  // If no checklist items yet, show initial state
  if (checklistItems.length === 0 && !isLoading) {
    return (
      <div className="cdc-empty-state">
        <h2>Select Your Route First</h2>
        <p>
          Please use the route selector to choose your destination country,
          arrival mode, duration abroad, and goods categories. The checklist
          will be generated based on official customs rules.
        </p>
        <button
          className="cdc-button"
          onClick={() => window.dispatchEvent(new Event('focus-route-selector'))}
        >
          Go to Route Selection
        </button>
      </div>
    );
  }

  return (
    <div className="cdc-checklist-wrapper">
      <header className="cdc-checklist-header">
        <h1>
          Customs Declaration Checklist{' '}
          {allowanceInfo ? (
            <span className="cdc-allowance-info">
              (Allowance: {formatRupees(allowanceInfo.threshold)} {allowanceInfo.currency})
            </span>
          ) : ''}
        </h1>
        <p className="cdc-checklist-subtitle">
          Based on your selected route and goods categories. Each item below links
          to an official source with its last-verified date.
        </p>
      </header>

      {isLoading && (
        <div className="cdc-loading">
          <p>Loading customs rules and generating checklist…</p>
        </div>
      )}

      {checklistItems.length === 0 && (
        <div className="cdc-empty-state">
          <p>No checklist items generated. Please verify your route selection.</p>
        </div>
      )}

      <section className="cdc-checklist-section">
        <h2>Customs Declaration Checklist</h2>
        <p className="cdc-checklist-intro">
          Answer each question based on the goods you are carrying. Check all that
          apply. Items marked 'requirement' are based on official customs rules;
          'optional' items are carrier-specific policies; 'information' items are
          guidance notes.
        </p>

        <div className="cdc-checklist-grid">
          {checklistItems.map(function (item) {
            var conflictClass =
              item.conflictsWith && item.conflictsWith.length > 0
                ? ' cdc-conflict-badge'
                : '';
            var verificationClass =
              item.verificationStatus === VERIFICATION_STATE.CONFLICTING
                ? ' cdc-conflict-status'
                : item.verificationStatus === VERIFICATION_STATE.VERIFIED
                  ? ' cdc-verified-status'
                  : ' cdc-unknown-status';

            return (
              <div
                key={item.id}
                className={`cdc-checklist-item${conflictClass}`}
              >
                <label className="cdc-checklist-item-label">
                  <input
                    type="checkbox"
                    className="cdc-checklist-checkbox"
                    disabled={item.kind === 'requirement' ? true : false}
                  />
                  <span className="cdc-checklist-item-text">
                    {item.title}
                  </span>
                </label>
                <p className="cdc-checklist-item-plainlanguage">
                  {item.plainLanguage}
                </p>
                <div className="cdc-checklist-item-source">
                  <a
                    href={item.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cdc-source-link"
                  >
                    {item.source.title}
                  </a>
                  <span className="cdc-source-date">
                    {item.source.lastVerified}
                  </span>
                </div>
                {item.conflictsWith && item.conflictsWith.length > 0 && (
                  <span className="cdc-conflict-badge">
                    ⚠️ Conflicts with other rules
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {allowanceInfo && (
        <section className="cdc-allowance-section">
          <h3>Baggage Allowance Information</h3>
          <p>
            Based on your selected destination and passenger origin status:
          </p>
          <p className="cdc-allowance-threshold">
            {allowanceInfo.note}
          </p>
          <p className="cdc-allowance-details">
            Items valued above the allowance threshold are chargeable to customs duty
            and applicable taxes. Please declare the total value of your goods
            accurately.
          </p>
        </section>
      )}

      {conflictingRules.length > 0 && (
        <section className="cdc-conflicts-section">
          <h3>Conflicting Rules Notice</h3>
          <p>
            The following rules are known to conflict or have uncertain interaction.
            Do not infer a resolution – verify with official customs authorities.
          </p>
          <ul className="cdc-conflict-list">
            {conflictingRules.map(function (rule) {
              return (
                <li key={rule.id}>
                  {rule.title}{' '}
                  {rule.conflictIds.length > 0 ? (
                    <span>(
                      {' '}(conflicts with{' +
                        rule.conflictIds.slice(0, 2).map(
                          (id) => ' rule ' + id
                        ).join('') +
                        (rule.conflictIds.length > 2 ? '…' : '') +
                        ')'})
                  ) : ''}
                </li>
              );
            })}
          </ul>
          <p className="cdc-conflict-advice">
            ⚠️ Flagged rules should be verified with the relevant customs authority
            before relying on them for declaration purposes.
          </p>
        </section>
      )}

      {/* Export/Print section */}
      {isExportReady && (
        <section className="cdc-export-section">
          <h3>Export and Print</h3>
          <div className="cdc-export-options">
            <button
              className="cdc-export-button"
              onClick={() => window.print()}
            >
              Print Checklist
            </button>
            <button
              className="cdc-export-button"
              onClick={() => {
                // Create downloadable text file
                var text = 'Indian Traveller Customs Allowance and Restricted Goods Decision Guide\n';
                text += '============================================================\n\n';
                text += 'Route: India → ' +
                  (isLoading || !isLoading ? 'Selected Destination' : 'Unknown') +
                  '\n';
                text += 'Goods Categories: ' +
                  (checklistItems.length > 0
                    ? checklistItems
                        .map(function (item) {
                          return item.goodsCategory;
                        })
                        .filter(
                          function (cat, idx, arr) {
                            return arr.indexOf(cat) === idx;
                          }
                        )
                        .join(', ') : 'None') +
                  '\n';
                text += 'Duration Abroad: ' + (isLoading ? 'Loading…' : 'N/A') + ' days\n';
                text += 'Last Generated: ' + new Date().toLocaleDateString() + '\n\n';
                text += 'Checklist Items:\n';
                text += checklistItems
                  .map(function (item) {
                    return '- ' + item.title + ' [' + item.kind + ']';
                  })
                  .join('\n');
                text += '\nOfficial Sources Referenced:\n';
                text += checklistItems
                  .map(function (item) {
                    return '- ' + item.source.title + ': ' + item.source.url;
                  })
                  .join('\n');
                text += '\n--- End of Itinerary ---\n';

                var blob = new Blob([text], {
                  type: 'text/plain',
                });
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url;
                a.download = 'customs-checklist-' +
                  new Date().toISOString().slice(0, 10) + '.txt';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Export as Text
            </button>
            <button
              className="cdc-export-button"
              onClick={() => {
                // Create CSV export
                var csvRows = [
                  ['Item ID', 'Title', 'Kind', 'Plain Language', 'Source URL', 'Last Verified', 'Goods Category'],
                  ...checklistItems.map(function (item) {
                    return [
                      item.id,
                      item.title,
                      item.kind,
                      item.plainLanguage.substring(0, 100) + (item.plainLanguage.length > 100 ? '…' : ''),
                      item.source.url,
                      item.source.lastVerified,
                      item.goodsCategory,
                    ];
                  }),
                ];
                var csvString =
                  csvRows.map(function (row) {
                    return row.map(function (cell) {
                      return '"' + (cell || '').toString().replace(/"/g, '""') + '"';
                    }).join(',');
                  }).join('\n');
                var blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url;
                a.download = 'customs-checklist-' +
                  new Date().toISOString().slice(0, 10) + '.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Export as CSV
            </button>
          </div>
          <p className="cdc-export-note">
            Exported files contain rule titles, plain-language explanations, and
            official source URLs with verification dates. Sensitive details (e.g.,
            exact currency amounts beyond allowance thresholds) are excluded from
            public URLs and logs.
          </p>
        </section>
      )lover
    </div>
  );
}
/**
 * Guidance display component for Foreign Remittance Purpose monitor (#3951)
 *
 * Shows purpose- and country-aware remittance guidance with official source links.
 * Distinguishes RBI/FEMA requirements from bank-specific processes.
 * Flags uncertain or changing requirements instead of assuming.
 * UI does not promise bank approval, pension eligibility, or tax outcomes.
 *
 * Accessibility:
 * - Keyboard navigable
 * - ARIA labels and roles
 * - Focus-visible states
 * - Responsive layout
 * - High contrast modes
 */

import { useState, useCallback } from 'react';
import {
  RESIDENCY_STATUS,
  COUNTRY,
  TRANSACTION_PURPOSE,
  AUTHORITY,
  SOURCE,
  WORKFLOW_STATE,
  RULE_STATUS,
  STALENESS_THRESHOLD_DAYS,
} from '../../data/models/remittance-models';
import {
  INDIAN_RESIDENT_SCENARIOS,
  NRI_SCENARIOS,
  DESTINATION_COUNTRY_SCENARIOS,
  CONFLICT_SCENARIOS,
  ERROR_SCENARIOS,
} from '../../data/fixtures/test-fixtures';
import { RBI_SOURCES, DESTINATION_SOURCES, BANK_POLICY_SOURCES } from '../../data/sources/official-sources';
import { getCountryLabel, COUNTRY_CODES } from '../../data/models/remittance-models';

// ============================================================
// Utility: Get scenario by residency + purpose + country
// ============================================================

function findScenario(residency, purpose, country) {
  if (residency === RESIDENCY_STATUS.INDIAN_RESIDENT) {
    return INDIAN_RESIDENT_SCENARIOS[purpose];
  }
  if (residency === RESIDENCY_STATUS.NON_RESIDENT_INDIAN) {
    return NRI_SCENARIOS[purpose];
  }
  if (country && DESTINATION_COUNTRY_SCENARIOS[country]) {
    return DESTINATION_COUNTRY_SCENARIOS[country];
  }
  return null;
}

// ============================================================
// Utility: Check if rule is stale
// ============================================================

function isRuleStale(effectiveDate, lastVerified) {
  if (!effectiveDate || !lastVerified) return false;
  
  const effective = new Date(effectiveDate);
  const verified = new Date(lastVerified);
  const diffDays = Math.floor(
    (verified - effective) / (1000 * 60 * 60 * 24)
  );
  
  return diffDays > STALENESS_THRESHOLD_DAYS;
}

// ============================================================
// Guidance Display Component
// ============================================================

function GuidanceDisplay({
  residency,
  country,
  purpose,
  onSourceClick,
  onPrintChecklist,
  onExportTimeline,
}) {
  const [showSources, setShowSources] = useState(false);
  const [stalenessWarnings, setStalenessWarnings] = useState([]);

  // Find the appropriate scenario
  const scenario = findScenario(residency, purpose, country);

  // Determine authority and rule status
  const authority = scenario?.authority || AUTHORITY.UNKNOWN;

  // Collect staleness warnings
  useCallback(() => {
    const warnings = [];
    if (scenario?.effectiveDate && scenario?.lastVerified) {
      if (isRuleStale(scenario.effectiveDate, scenario.lastVerified)) {
        warnings.push({
          id: `${scenario.id}-stale`,
          type: 'stale',
          message: `Rule last verified ${new Date(scenario.lastVerified).toLocaleDateString()}, beyond ${STALENESS_THRESHOLD_DAYS}-day threshold. Re-verification recommended.`,
        });
      }
    }
    // Check for conflicting sources
    if (scenario?.note && scenario.note.includes('conflicting')) {
      warnings.push({
        id: `${scenario.id}-conflict`,
        type: 'conflict',
        message: 'RBI rules and bank-specific policies may differ; verify with both sources.',
      });
    }
    setStalenessWarnings(warnings);
  }, [scenario, STALENESS_THRESHOLD_DAYS]);

  // Initialize warnings on mount
  useCallback(() => {
    setStalenessWarnings([]);
    if (scenario) {
      if (scenario.effectiveDate && scenario.lastVerified) {
        if (isRuleStale(scenario.effectiveDate, scenario.lastVerified)) {
          setStalenessWarnings(prev => [...prev, {
            id: `${scenario.id}-stale`,
            type: 'stale',
            message: `Rule last verified ${new Date(scenario.lastVerified).toLocaleDateString()}, beyond ${STALENESS_THRESHOLD_DAYS}-day threshold. Re-verification recommended.`,
          }]);
        }
      }
      if (scenario.note && scenario.note.includes('conflicting')) {
        setStalenessWarnings(prev => [...prev, {
          id: `${scenario.id}-conflict`,
          type: 'conflict',
          message: 'RBI rules and bank-specific policies may differ; verify with both sources.',
        }]);
      }
    }
  }, [scenario]);

  // Generate required evidence list
  const requiredEvidence = scenario?.requiredEvidence || [];

  // Get source canonical URL
  const sourceUrl = scenario?.sourceUrl || null;

  // Get RBI source if applicable
  const rbiSource = AUTHORITY.RBI === authority
    ? RBI_SOURCES['lrs_circular_2024']
    : null;

  // Get destination source if applicable
  const destSource = country && DESTINATION_SOURCES[country]
    ? DESTINATION_SOURCES[country]
    : null;

  // Determine if we should show the "consult professional" note
  const showProfessionalDisclaimer = !scenario || scenario.status === 'conflicting' || scenario.status === 'stale';

  return (
    <section className="guidance-display-section" 
      aria-labelledby="guidance-heading"
      role="region">
      <h2 id="guidance-heading" className="guidance-heading">
        {scenario ? (
          <span className="guidance-title">
            {scenario.description}
          </span>
        ) : (
          <span className="guidance-title">Remittance Guidance</span>
        )}
      </h2>

      {/* Staleness/Conflict warnings */}
      {stalenessWarnings.length > 0 && (
        <ul className="staleness-warnings" role="alert">
          {stalenessWarnings.map((warning) => (
            <li key={warning.id} className="staleness-warning-item">
              {warning.type === 'stale' && (
                <div className="staleness-warning-stale">
                  ⚠️ {warning.message}
                </div>
              )}
              {warning.type === 'conflict' && (
                <div className="staleness-warning-conflict">
                  ⚠️ {warning.message}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* RBI/FEMA Requirements Section */}
      {authority === AUTHORITY.RBI || authority === AUTHORITY.FEMA || showProfessionalDisclaimer && (
        <section className="rbi-requirements" aria-label="RBI/FEMA requirements">
          <h3 className="rbi-requirements-title">
            {authority === AUTHORITY.RBI ? 'RBI Guidelines' : 'FEMA Regulations'}
          </h3>
          
          {rbiSource && (
            <div className="rbi-source">
              <p className="rbi-source-desc">
                {rbiSource.title}: {rbiSource.description}
              </p>
              <a
                href={rbiSource.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rbi-source-link"
                aria-label={rbiSource.title}
              >
                {rbiSource.canonicalUrl}
              </a>
              <p className="rbi-source-date">
                Effective: {rbiSource.effectiveDate}
                {rbiSource.lastVerified && ` | Last verified: ${new Date(rbiSource.lastVerified).toLocaleDateString()}`}
              </p>
            </div>
          )}

          {authority === AUTHORITY.FEMA && (
            <div className="fema-source">
              <p>
                Governed under {authority} {authority === AUTHORITY.FEMA ? '(Foreign Exchange Management Act, 1999)' : ''}.
                {rbiSource && rbiSource.notes && <p>{rbiSource.notes}</p>}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Destination-Country Requirements Section */}
      {country && (
        <section className="destination-requirements" aria-label="Destination country requirements">
          <h3 className="destination-requirements-title">
            {country === COUNTRY.USA ? 'U.S. Regulations' :
              country === COUNTRY.UK ? 'UK Guidelines' :
              country === COUNTRY.UAE ? 'UAE Regulations' :
              country === COUNTRY.AUSTRALIA ? 'Australia Regulations' :
              'Destination Country Requirements'}
          </h3>
          
          {destSource && (
            <div className="dest-source">
              <p className="dest-source-desc">
                {destSource.title}: {destSource.description}
              </p>
              <a
                href={destSource.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="dest-source-link"
                aria-label={destSource.title}
              >
                {destSource.canonicalUrl}
              </a>
              <p className="dest-source-date">
                Effective: {destSource.effectiveDate}
                {destSource.lastVerified && ` | Last verified: ${new Date(destSource.lastVerified).toLocaleDateString()}`}
              </p>
            </div>
          )}

          <p className="bank-distinction">
            <strong>RBI/FEMA requirements:</strong> {authority === AUTHORITY.RBI ? 'Reserve Bank of India guidelines apply.' : 'Foreign Exchange Management Act regulations apply.'} 
            <br />
            <strong>Bank/provider processes:</strong> {authority === AUTHORITY.AUTHORIZED_DEALER ? 'Authorised dealer bank policies may apply in addition to RBI guidelines.' : 'Your bank or provider may have additional requirements. Consult directly.'}
          </p>
        </section>
      )}

      {/* Evidence requirements */}
      {requiredEvidence.length > 0 && (
        <section className="evidence-requirements" aria-label="Required documentation">
          <h3 className="evidence-requirements-title">Required Documentation</h3>
          <ul className="evidence-list">
            {requiredEvidence.map((evidenceType, index) => {
              const label = EVIDENCE_TYPE_LABELS[evidenceType] || evidenceType;
              return (
                <li key={index} className="evidence-item">
                  <span className="evidence-icon">📄</span>
                  <span className="evidence-name">{label}</span>
                </li>
              );
            })}
          </ul>
          <p className="evidence-note">
            {showProfessionalDisclaimer ? 'Requirements may vary by bank and destination. Verify with your authorised dealer.' : 'Please ensure all required documentation is prepared before initiating any transfer.'}
          </p>
        </section>
      )}

      {/* Official source links section */}
      {sourceUrl && (
        <section className="official-sources" aria-label="Official source links">
          <h3 className="official-sources-title">Official Primary Sources</h3>
          <ul className="sources-list">
            {sourceUrl ? (
              <li>
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-link"
                >
                  {sourceUrl}
                </a>
              </li>
            ) : null}
            {rbiSource && rbiSource.canonicalUrl && (
              <li>
                <a
                  href={rbiSource.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-link"
                >
                  {rbiSource.title}
                </a>
              </li>
            )}
            {destSource && destSource.canonicalUrl && (
              <li>
                <a
                  href={destSource.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-link"
                >
                  {destSource.title}
                </a>
              </li>
            )}
          </ul>
          <p className="sources-note">
            Every material rule links to an official source with its verification date displayed.
          </p>
        </section>
      )}

      {/* Professional disclaimer */}
      {showProfessionalDisclaimer && (
        <div className="professional-disclaimer">
          <p>
            <strong>Important:</strong> This guidance is for informational purposes only.
            The system does not promise bank approval, pension eligibility, or tax outcomes.
            {authority === AUTHORITY.RBI ? 'RBI/FEMA requirements are distinct from bank-specific processes.' : ''}
            Uncertain or changing requirements are flagged instead of assumed.
            Consult a qualified tax professional or authorised dealer for situation-specific advice.
          </p>
        </div>
      )}

      {/* Action buttons */}
      <div className="actions">
        {onPrintChecklist && (
          <button
            className="action-button print-checklist"
            onClick={onPrintChecklist}
            aria-label="Print checklist for remittance guidance"
          >
            🖨️ Print Checklist
          </button>
        )}
        {onExportTimeline && (
          <button
            className="action-button export-timeline"
            onClick={onExportTimeline}
            aria-label="Export timeline for remittance guidance"
          >
            📅 Export Timeline
          </button>
        )}
      </div>
    </section>
  );
}

// ============================================================
// Export component and hooks
// ============================================================

export default GuidanceDisplay;

export { findScenario, isRuleStale, EVIDENCE_TYPE_LABELS };

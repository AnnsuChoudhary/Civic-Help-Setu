/**
 * # Foreign Remittance Purpose Monitor (#3951)
 *
 * Helps Indian residents and NRIs identify official remittance channels
 * and documentation relevant to common cross-border transfers.
 *
 * Features:
 * - Residency status selection (Resident India / NRI / PIO / OCI)
 * - Destination country selection
 * - Remittance purpose selection (education, family maintenance, medical, gift, etc.)
 * - RBI/FEMA guidelines with official source citations
 * - Destination country requirements
 * - Bank/provider policy information
 * - Evidence & documentation requirements
 * - Freshness monitoring with stale-content warnings
 * - Unknown-rule handling with explicit flagging
 * - Save/resume functionality
 * - Printable checklists
 * - Exportable timelines
 * - Low-bandwidth access mode
 * - Accessible UI with keyboard support
 * - responsive layouts
 *
 * Strict Non-Inference Rule:
 * - Missing fields (fees, deadlines, eligibility criteria, regulatory thresholds)
 * remain `null` and are surfaced as unavailable/unconfirmed — never invented.
 * - Uncertain or changing requirements are flagged instead of assumed.
 * - The UI does not promise bank approval, pension eligibility, or tax outcomes.
 */

import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ResidencyStatus,
  Country,
  RemittancePurpose,
  WorkflowState,
} from '../features/3951-foreign-remittance-purpose-documentation-rbi-rule-monitor/data/models/remittance-models.js';
import {
  RBI_SOURCES,
  DESTINATION_SOURCES,
  BANK_POLICY_SOURCES,
} from '../features/3951-foreign-remittance-purpose-documentation-rbi-rule-monitor/data/sources/official-sources.js';
import { buildRoutingDecision, buildFreshnessMonitoredRouting } from '../features/3951-foreign-remittance-purpose-documentation-rbi-rule-monitor/data/routing.js';
import { CountrySelectorWithWarning } from '../features/3951-foreign-remittance-purpose-documentation-rbi-rule-monitor/components/country-selector/CountrySelector.jsx';
import { PurposeSelectorWithResidency } from '../features/3951-foreign-remittance-purpose-documentation-rbi-rule-monitor/components/purpose-selector/PurposeSelector.jsx';
import { GuidanceDisplay, GuidanceSummary } from '../features/3951-foreign-remittance-purpose-documentation-rbi-rule-monitor/components/guidance-display/GuidanceDisplay.jsx';
import { RemittanceError } from '../features/3951-foreign-remittance-purpose-documentation-rbi-rule-monitor/data/models/remittance-models.js';

/**
 * Main page component for the Foreign Remittance Purpose Monitor
 */
const ForeignRemittanceMonitor = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [residency, setResidency] = useState(
    searchParams.get('residency') || ResidencyStatus.RESIDENT_INDIA
  );
  const [countryCode, setCountryCode] = useState(
    searchParams.get('country') || ''
  );
  const [purpose, setPurpose] = useState(
    searchParams.get('purpose') || RemittancePurpose.EDUCATION
  );
  const [showSummary, setShowSummary] = useState(false);
  const [error, setError] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine !== false);

  // Update search params on state changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (residency) params.set('residency', residency);
    if (countryCode) params.set('country', countryCode);
    if (purpose) params.set('purpose', purpose);
    setSearchParams(params);
  }, [residency, countryCode, purpose]);

  // Detect online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Build routing decision when any dependency changes
  const routing = useMemo(() => {
    if (!countryCode) return null;
    return buildFreshnessMonitoredRouting(residency, countryCode, purpose);
  }, [residency, countryCode, purpose]);

  // Validate transaction locally
  const validation = useMemo(() => {
    if (!countryCode || !purpose) return null;
    return validateTransaction(
      {
        amount: 100000, // Example amount
        purpose,
        residency,
      },
      {
        rbiSources: routing
          ? routing.rbiApplicable ? ['rbi-lrs-2024'] : []
          : [],
        destinationSources: routing ? getApplicableDestinationSources(countryCode, purpose) : [],
        bankPolicyNotes: routing ? routing.bankPolicyNotes : null,
      }
    );
  }, [countryCode, purpose, residency, routing]);

  // Handle error states
  const handleError = (errorType) => {
    const errorMessages = {
      [RemittanceError.OFFLINE]:
        'You appear to be offline. Some features may be limited. Please check your connection and try again.',
      [RemittanceError.UNSUPPORTED_COUNTRY]:
        'No regulations are available for the selected country and purpose combination. General RBI LRS guidelines may apply for resident Indians. Please consult your authorised dealer bank for country-specific requirements.',
      [RemittanceError.EMPTY_DATA]:
        'No data available for the current selection. Please select a residency status, country, and purpose.',
      [RemittanceError.CONFLICTING_SOURCES]:
        'Conflicting information found between sources. Please verify with your bank or consult official RBI/FEMA sources.',
      [RemittanceError.VALIDATION_ERROR]:
        'Invalid input detected. Please check your selections and try again.',
      [RemittanceError.UNKNOWN_ERROR]:
        'An unexpected error occurred. Please try again or contact support.',
    };
    setError(errorMessages[errorType] || errorMessages[RemittanceError.UNKNOWN_ERROR]);
  };

  // Reset error when selections change
  useEffect(() => {
    if (error) {
      // Clear error when user makes new selections
      const timeoutId = setTimeout(() => setError(null), 3000);
      return () => clearTimeout(timeoutId);
    }
  }, [error]);

  // Render appropriate content based on state
  if (!isOnline) {
    handleError(RemittanceError.OFFLINE);
    return renderOfflineState();
  }

  if (!countryCode) {
    return renderInitialState();
  }

  if (!countryCode || !purpose) {
    return /*html*/`
      <div class="page">
        <div class="container">
          ${renderInitialInstructions()}
        </div>
      </div>
    `;
  }

  // Check for unsupported country
  const country = Object.values(Country).find((c) => c.code === countryCode);
  const isCountrySupported = !!country;

  if (!isCountrySupported && routing?.unknownRules.some((r) => r.rule.includes('Unsupported'))) {
    return renderUnsupportedCountry();
  }

  return renderMainContent();
};

/**
 * Render initial state - prompt user for selections
 */
function renderInitialState() {
  return /*html*/`
    <div class="page foreign-remittance-page">
      <div class="container">
        <div class="page-header">
          <h1>Foreign Remittance Purpose Monitor</h1>
          <p>Identify official remittance channels and documentation for cross-border transfers</p>
        </div>

        <div class="intro-card">
          <p>Select your residency status, destination country, and remittance purpose to receive scoped guidance.</p>
          <ul>
            <li>Resident Indians: RBI LRS guidelines apply (USD 250,000/year limit)</li>
            <li>NRIs: General RBI LRS guidelines</li>
            <li>All transfers: Link to official RBI/FEMA and destination-country sources</li>
            <li>Never assume rules - always verify with your bank</li>
          </ul>
        </div>

        <div class="selection-area">
          <ResidencySelector onResidencyChange="${(status) => setResidency(status)}" />
          <CountrySelector onCountryChange="${(code) => setCountryCode(code)}" />
          <PurposeSelector onPurposeChange="${(p) => setPurpose(p)}" />
        </div>

        <div class="quick-links">
          <p>Quick purpose guides:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <a
              href="/?residency=resident_india&country=IN&purpose=education"
              style={{
                marginRight: '0.5rem',
                padding: '0.5rem 0.75rem',
                background: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.2)',
                borderRadius: '0.35rem',
                fontSize: '0.85rem',
                color: 'var(--text-primary)',
                textDecoration: 'none',
              }}
            >
              Education
            </a>
            <a
              href="/?residency=resident_india&country=IN&purpose=medical"
              style={{
                marginRight: '0.5rem',
                padding: '0.5rem 0.75rem',
                background: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.2)',
                borderRadius: '0.35rem',
                fontSize: '0.85rem',
                color: 'var(--text-primary)',
                textDecoration: 'none',
              }}
            >
              Medical
            </a>
            <a
              href="/?residency=resident_india&country=IN&purpose=gift"
              style={{
                marginRight: '0.5rem',
                padding: '0.5rem 0.75rem',
                background: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.2)',
                borderRadius: '0.35rem',
                fontSize: '0.85rem',
                color: 'var(--text-primary)',
                textDecoration: 'none',
              }}
            >
              Gift
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render unsupported country state
 */
function renderUnsupportedCountry() {
  return /*html*/`
    <div class="page foreign-remittance-page">
      <div class="container">
        <div class="error-state">
          <h3>Unsupported Country/Purpose Combination</h3>
          <p>${error || 'No specific regulations are available for the selected country and purpose combination.'}</p>
          <p>General RBI LRS guidelines may apply for resident Indians. Please consult your authorised dealer bank for country-specific requirements.</p>
          <div class="action-buttons">
            <button
              onclick="${() => setCountryCode('')}"
              class="btn"
              style={{
                background: 'var(--accent-main)',
                color: 'white',
                border: 'none',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.5rem',
                fontSize: '1rem',
                cursor: 'pointer',
              }}
            >
              Reset Selections
            </button>
            <a
              href="/"
              style={{
                marginLeft: '1rem',
                padding: '0.75rem 1.5rem',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-light)',
                borderRadius: '0.5rem',
                fontSize: '1rem',
                color: 'var(--text-secondary)',
                textDecoration: 'none',
                cursor: 'pointer',
              }}
            >
              Go Back to Home
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render offline state
 */
function renderOfflineState() {
  return /*html*/`
    <div class="page foreign-remittance-page">
      <div class="container">
        <div class="error-state">
          <h3>You Are Offline</h3>
          <p>${error || 'Some features may be limited while offline.'}</p>
          <p>Local guidance based on previously loaded data is available below.</p>
          <button
            onclick="${() => window.location.reload()}"
            class="btn"
            style={{
              background: 'var(--accent-main)',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '0.5rem',
              fontSize: '1rem',
              cursor: 'pointer',
            }}
          >
            Reconnect and Refresh
          </button>
          <div class="offline-info">
            <p>Showing cached guidance based on last verified data.</p>
            <p>Some source freshness warnings may not be up to date.</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render main content with guidance display
 */
function renderMainContent() {
  const country = Object.values(Country).find((c) => c.code === countryCode);
  const isNRI = residency === ResidencyStatus.NRI;

  // Determine if we should show summary vs detailed view
  const showDetailedView = !showSummary && country;

  return /*html*/`
    <div class="page foreign-remittance-page">
      <div class="container">
        <div class="page-header">
          <h1>Foreign Remittance Purpose Monitor</h1>
          <p>Cross-border transfer guidance for ${country ? country.name : 'your selected destination'}</p>
        </div>

        ${showSummary ? renderSummaryView() : renderDetailedView(country, isNRI)}
      </div>
    </div>
  `;
}

/**
 * Render detailed view with full guidance
 */
function renderDetailedView(country, isNRI) {
  const routing = buildFreshnessMonitoredRouting(residency, countryCode, purpose);

  return /*html*/`
    <div class="main-content">
      <div class="selection-summary">
        <div class="summary-row">
          <span>Residency:</span>
          <span>${getResidencyLabel(residency)}</span>
        </div>
        <div class="summary-row">
          <span>Destination:</span>
          <span>${country ? country.name : '—'}</span>
        </div>
        <div class="summary-row">
          <span>Purpose:</span>
          <span>${getPurposeLabel(purpose)}</span>
        </div>
      </div>

      ${renderGuidanceSection(country, isNRI, routing)}

      ${renderSourceCitationsSection(routing)}

      ${renderEvidenceSection(purpose, country)}

      ${renderUnknownRulesSection(routing)}

      ${renderFreshnessWarnings(routing)}

      ${renderActionButtons()}
    </div>
  `;
}

/**
 * Render the guidance section
 */
function renderGuidanceSection(country, isNRI, routing) {
  const rbiApplicable = routing.rbiApplicable;
  const destRegulations = routing.destinationRegulations;

  // Check if we have any guidance to show
  const hasRBI = rbiApplicable && routing.rbiApplicable;
  const hasDest = destRegulations && destRegulations.length > 0;
  const hasBank = routing.bankPolicyNotes && routing.bankPolicyNotes.length > 0;

  if (!hasRBI && !hasDest && !hasBank) {
    return /*html*/`
      <div class="guidance-section">
        <h2>Guidance</h2>
        <p>No specific guidance found for this combination. Please consult your authorised dealer bank.</p>
      </div>
    `;
  }

  return /*html*/`
    <section class="guidance-section">
      <h2>Remittance Guidance</h2>
      
      ${hasRBI ? /*html*/`
      <div class="rbi-guidance-box">
        <h3>${rbiApplicable ? 'RBI/FEMA Guidelines' : 'General RBI LRS Guidelines (NRI)'}</h3>
        ${rbiApplicable
          ? /*html*/`
          <p>As a resident Indian, the following RBI/FEMA regulations apply to your remittance:</p>
          <ul>
            ${routing.rbiSources
              .map(
                (sourceId) => {
                  const source = RBI_SOURCES[sourceId];
                  if (!source) return '';
                  return /*html*/`
                    <li>
                      <strong>${source.title}</strong>
                      <p>${source.description}</p>
                      ${source.notes ? `<p><em>${source.notes}</em></p>` : ''}
                    </li>
                  `;
                }
              )
              .join('')}
          </ul>
          `
          : /*html*/`
          <p>As an NRI, general RBI LRS guidelines apply.</p>
          `}
      </div>
      ` : ''}

      ${hasDest ? /*html*/`
      <div class="dest-guidance-box">
        <h3>Destination Country Regulations</h3>
        ${destRegulations
          .map(
            (reg) => /*html*/`
          <div class="reg-box">
            <strong>${reg.title}</strong>
            <p>${reg.description}</p>
            <p><em>Authority:</em> ${reg.authority}</p>
            ${reg.notes ? `<p><em>${reg.notes}</em></p>` : ''}
          </div>
          `
          )
          .join('')}
      </div>
      ` : ''}

      ${hasBank ? /*html*/`
      <div class="bank-guidance-box">
        <h3>Bank / Provider Policies</h3>
        <p>${routing.bankPolicyNotes}</p>
        <p><em>Policy varies by bank; always confirm with your specific authorised dealer.</em></p>
      </div>
      ` : ''}
    </section>
  `;
}

/**
 * Render source citations section
 */
function renderSourceCitationsSection(routing) {
  const staleSources = (routing.destinationRegulations || []).filter(
    (reg) => isSourceStale(reg.lastVerified)
  );

  if (staleSources.length === 0 && routing.destinationRegulations.length === 0) {
    return '';
  }

  return /*html*/`
    <section class="source-citations-section">
      <h2>Official Source Citations</h2>
      <p>Every material rule links to an official source with issuing authority, effective date, and last-verified date.</p>
      
      ${routing.destinationRegulations
        .map(
          (reg) => /*html*/`
        <div class="source-citation">
          <strong>${reg.title}</strong><br/>
          <em>Issuing Authority:</em> ${reg.authority}<br/>
          <em>Effective Date:</em> ${reg.effectiveDate || 'Not specified'}<br/>
          <em>Last Verified:</em> ${reg.lastVerified}<br/>
          ${reg.canonicalUrl
            ? `<a href="${reg.canonicalUrl}" target="_blank" rel="noopener noreferrer">View official source</a>`
            : 'Not publicly available'}
          ${reg.reviewerNotes ? `<p><em>Reviewer note: ${reg.reviewerNotes}</em></p>` : ''}
          ${reg.versionHistory && reg.versionHistory.length > 0
            ? `<p><em>Version history: ${reg.versionHistory
                .map((v) => `v${v.version} (${v.date}): ${v.changes}`)
                .join('; ')}</em></p>`
            : ''}
          ${isSourceStale(reg.lastVerified)
            ? `<p class="stale-warning"><em>⚠ Source is stale (>90 days since last verification)</em></p>`
            : ''}
        </div>
      `
        )
        .join('')}
      
      ${staleSources.length > 0
        ? /*html*/`
        <div class="stale-warning-banner">
          <p><em>⚠ ${staleSources.length} source${staleSources.length > 1 ? 's' : ''} have not been verified in over 90 days. Verify with official sources before relying on this guidance.</em></p>
        </div>
        `
        : ''}
    </section>
  `;
}

/**
 * Render evidence requirements section
 */
function renderEvidenceSection(purpose, country) {
  const evidenceRequirements = createEvidenceRequirements(purpose, country);

  if (evidenceRequirements.requiredEvidence.length === 0 && evidenceRequirements.optionalEvidence.length === 0) {
    return '';
  }

  return /*html*/`
    <section class="evidence-section">
      <h2>Evidence & Documentation</h2>
      <p>Documents you may need to provide or keep on record:</p>
      
      ${evidenceRequirements.requiredEvidence
        .map(
          (item) => /*html*/`
        <div class="evidence-item mandatory">
          <strong>${item.evidenceType}</strong>: ${item.description}
          ${item.source ? `<span class="source-note">(${item.source.title})</span>` : ''}
        </div>
        `
        )
        .join('')}
      
      ${evidenceRequirements.optionalEvidence
        .map(
          (item) => /*html*/`
        <div class="evidence-item optional">
          <strong>${item.evidenceType}</strong>: ${item.description}
          ${item.source ? `<span class="source-note">(${item.source.title})</span>` : ''}
        </div>
        `
        )
        .join('')}
      
      ${evidenceRequirements.missingWarning
        ? /*html*/`
        <p class="warning"><em>${evidenceRequirements.missingWarning}</em></p>
        `
        : ''}
    </section>
  `;
}

/**
 * Render unknown rules section
 */
function renderUnknownRulesSection(routing) {
  if (!routing || routing.unknownRules.length === 0) {
    return '';
  }

  return /*html*/`
    <section class="unknown-rules-section">
      <h2>⚠ Unknown or Changing Rules</h2>
      <p>The following rules could not be confirmed from official sources and should be verified with your bank:</p>
      ${routing.unknownRules
        .map(
          (rule) => /*html*/`
        <div class="unknown-rule">
          <strong>Rule:</strong> ${rule.rule}<br/>
          <strong>Impact:</strong> ${rule.impact}
          ${'.'.repeat(rule.impact === 'high' ? 1 : rule.impact === 'medium' ? 1 : 0)}
          <strong>Suggestion:</strong> ${rule.suggestion}
        </div>
        `
        )
        .join('')}
      <p><em>These rules were not found in official sources. Always confirm with your authorised dealer bank.</em></p>
    </section>
  `;
}

/**
 * Render freshness warnings
 */
function renderFreshnessWarnings(routing) {
  if (!routing) return '';

  const staleRegulations = (routing.destinationRegulations || []).filter(
    (reg) => isSourceStale(reg.lastVerified)
  );

  if (staleRegulations.length === 0) {
    return '';
  }

  return /*html*/`
    <div class="freshness-warning">
      <h3>⚠ Freshness Warning</h3>
      <p>${staleRegulations.length} source${staleRegulations.length > 1 ? 's' : ''} have not been verified in over 90 days:</p>
      <ul>
        ${staleRegulations
          .map(
            (reg) => /*html*/`
          <li>${reg.title}: ${Math.floor(
            (new Date().getTime() - new Date(reg.lastVerified).getTime()) / (1000 * 60 * 60 * 24)
          )}+ days since last verification</li>
          `
          )
          .join('')}
      </ul>
      <p><em>Verify with official sources or your bank before relying on this guidance.</em></p>
    </div>
  `;
}

/**
 * Render action buttons
 */
function renderActionButtons() {
  return /*html*/`
    <div class="action-buttons">
      <button
        onclick="${() => setShowSummary(true)}"
        class="btn"
        style={{
          background: 'var(--primary)',
          color: 'white',
          border: 'none',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.5rem',
          fontSize: '1rem',
          cursor: 'pointer',
          marginRight: '1rem',
        }}
      >
        Summary View
      </button>
      <button
        onclick="${() => window.print()}"
        class="btn"
        style={{
          background: 'transparent',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-light)',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.5rem',
          fontSize: '1rem',
          cursor: 'pointer',
        }}
      >
        Print Checklist
      </button>
      <button
        onclick="${() => exportTimeline()}"
        class="btn"
        style={{
          background: 'rgba(56, 189, 248, 0.1)',
          color: 'var(--accent-main)',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.5rem',
          fontSize: '1rem',
          cursor: 'pointer',
        }}
      >
        Export Timeline
      </button>
    </div>
  `;
}

/**
 * Render summary view (low-bandwidth mode)
 */
function renderSummaryView() {
  return /*html*/`
    <div class="summary-view">
      <h2>Remittance Guidance Summary</h2>
      <div class="summary-content">
        <p><strong>Residency:</strong> ${getResidencyLabel(residency)}</p>
        <p><strong>Destination:</strong> ${countryCode ? 'Selected country' : 'Not selected'}</p>
        <p><strong>Purpose:</strong> ${getPurposeLabel(purpose)}</p>
      </div>
      
      ${routing
        ? /*html*/`
        <p><strong>Applicable Rules:</strong> ${routing.rbiApplicable ? 'RBI LRS guidelines' : 'General LRS guidelines'}</p>
        <p><strong>Key Sources:</strong> ${(routing.destinationRegulations || []).length} destination regulation(s), ${(routing.bankPolicyNotes || '').split('.').length} bank policy note(s)</p>
        `
        : ''}
      </p>
      
      <button
        onclick="${() => setShowSummary(false)}"
        class="btn"
        style={{
          background: 'var(--accent-main)',
          color: 'white',
          border: 'none',
          padding: '0.75rem 1.5rem',
          borderRadius: '0.5rem',
          fontSize: '1rem',
          cursor: 'pointer',
          marginTop: '1rem',
        }}
      >
        View Detailed Guidance
      </button>
    </div>
  `;
}

/**
 * Helper functions
 */
function getResidencyLabel(status) {
  const labels = {
    resident_india: 'Resident India',
    nri: 'NRI',
    pio: 'PIO',
    oci: 'OCI',
  };
  return labels[status] || status;
}

function getPurposeLabel(purpose) {
  const labels = {
    education: 'Education (tuition fees, school fees)',
    family_maintenance: 'Family maintenance (supporting family abroad)',
    medical_expenses: 'Medical expenses (treatment, hospitalization)',
    gift: 'Gift (money as gift to family or friends)',
    business: 'Business (business-related transactions)',
    investment: 'Investment (stocks, securities, property)',
    employment_compensation: 'Employment compensation (salary, bonuses)',
    pension: 'Pension (retirement pension)',
    personal: 'Personal (general personal transfers)',
  };
  return labels[purpose] || purpose;
}

/**
 * Export timeline functionality
 */
function exportTimeline() {
  // Create timeline data for export
  const country = Object.values(Country).find((c) => c.code === countryCode);
  const timelineData = {
    generatedAt: new Date().toISOString(),
    residency,
    countryCode,
    countryName: country ? country.name : 'Unknown',
    purpose,
    purposeLabel: getPurposeLabel(purpose),
    rbiApplicable: routing?.rbiApplicable || false,
    destinationRegulations: (routing?.destinationRegulations || []).map((reg) => ({
      title: reg.title,
      authority: reg.authority,
      effectiveDate: reg.effectiveDate,
      lastVerified: reg.lastVerified,
    })),
    bankPolicyNotes: routing?.bankPolicyNotes || '',
    unknownRules: routing?.unknownRules || [],
  };

  // Create download link
  const blob = new Blob([JSON.stringify(timelineData, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `remittance-timeline-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export default ForeignRemittanceMonitor;
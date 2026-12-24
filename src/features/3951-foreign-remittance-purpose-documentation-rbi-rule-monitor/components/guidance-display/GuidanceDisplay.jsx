/**
 * # Guidance Display Component (#3951)
 *
 * Displays purpose-specific remittance guidance with official source citations.
 * Shows RBI/FEMA requirements vs bank-specific processes.
 * Freshness monitoring and stale-content warnings.
 * Handles error states and unknown rules.
 */

import {
  ResidencyStatus,
  RemittancePurpose,
  Authority,
  OfficialSource,
  RemittanceError,
  EvidenceRequirements,
  createEvidenceRequirements,
  buildFreshnessMonitoredRouting,
  isSourceStale,
  getApplicableRBISources,
  getApplicableDestinationSources,
} from '../../data/routing.js';
import {
  RBI_SOURCES,
  DESTINATION_SOURCES,
  BANK_POLICY_SOURCES,
} from '../../data/sources/official-sources.js';
import { Country } from '../../data/models/remittance-models.js';

/**
 * Renders the guidance display based on residency, country, and purpose
 */
export function GuidanceDisplay({
  residency,
  countryCode,
  purpose,
  showSources = true,
  showFreshness = true,
  showChecklist = false,
}) {
  // Build the routing decision with freshness monitoring
  const routing = buildFreshnessMonitoredRouting(residency, countryCode, purpose);

  // Determine if country is supported
  const country = Object.values(Country).find((c) => c.code === countryCode);
  const isCountrySupported = !!country;

  // Get evidence requirements
  const evidenceRequirements = createEvidenceRequirements(purpose, country);

  // Check for stale sources
  const staleSources = [];
  if (showFreshness) {
    routing.destinationRegulations.forEach((reg) => {
      if (isSourceStale(reg.lastVerified)) {
        staleSources.push({
          source: reg.id,
          title: reg.title,
          daysStale: Math.floor(
            (new Date().getTime() - new Date(reg.lastVerified).getTime()) /
              (1000 * 60 * 60 * 24)
          ),
        });
      }
    });
  }

  // Determine RBI applicability
  const rbiSources = getApplicableRBISources(purpose);
  const rbiApplicable = rbiSources.length > 0 && residency !== ResidencyStatus.NRI;

  // Get bank policy notes
  const { sources: bankSources, policyNotes } = getApplicableBankSources(purpose);

  // Generate unknown rules
  const unknownRules = routing.unknownRules || [];

  return /*html*/`
    <div class="guidance-display ${!isCountrySupported ? 'unsupported-country' : ''}"
         role="region"
         aria-label="Remittance guidance">
      
      ${!isCountrySupported
        ? /*html*/`
        <div class="error-state">
          <h3>Unsupported Destination Country</h3>
          <p>No specific regulations are available for the selected country and purpose combination.</p>
          <p>General RBI LRS guidelines may apply for resident Indians. Please consult your authorised dealer bank for country-specific requirements.</p>
          <button
            onclick="${() => window.location.hash = ''}"
            class="back-to-selection"
            aria-label="Go back to country/purpose selection"
          >
            Go Back
          </button>
        </div>
        `
        : ''}

      ${isCountrySupported && /*html*/`
      <div class="guidance-content">
        
        ${rbiApplicable || residency === ResidencyStatus.NRI
          ? /*html*/`
        <section class="rbi-guidance">
          <h3>${rbiApplicable ? 'RBI/FEMA Guidelines' : 'General RBI LRS Guidelines (NRI)'}</h3>
          
          ${rbiApplicable
            ? /*html*/`
          <p>As a resident Indian, the following RBI/FEMA regulations apply to your remittance:</p>
          `
            : /*html*/`
          <p>As an NRI, the following general RBI LRS guidelines apply:</p>
          `
          }
          
          ${rbiApplicable && routing.rbiApplicable
            ? /*html*/`
          <ul>
            ${rbiSources
              .map(
                (sourceId) => {
                  const source = RBI_SOURCES[sourceId];
                  if (!source) return '';
                  const freshness = isSourceStale(source.lastVerified)
                    ? ` (stale: ${Math.floor(
                        (new Date().getTime() - new Date(source.lastVerified).getTime()) /
                          (1000 * 60 * 60 * 24)
                      )} days)`
                    : '';
                  return /*html*/`
                    <li>
                      <strong>${source.title}</strong>${freshness}
                      <p>${source.description}</p>
                      ${source.notes ? `<p><em>${source.notes}</em></p>` : ''}
                    </li>
                  `;
                }
              )
              .join('')}
          </ul>
          `
            : ''}
          
          ${!rbiApplicable && routing.rbiApplicable
            ? /*html*/`
          <p>No specific RBI circular found for this purpose under LRS. Consult your authorised dealer bank for guidance.</p>
          `
            : ''}
        </section>
        `
          : ''}

        ${showSources && /*html*/`
        <section class="source-citations">
          <h3>Official Source Citations</h3>
          <p>Every material rule links to an official source with issuing authority, effective date, and last-verified date.</p>
          
          ${/* RBI Sources Section */`
          ${rbiApplicable || residency === ResidencyStatus.NRI
            ? /*html*/`
          <h4>RBI / FEMA Sources</h4>
          ${Object.values(RBI_SOURCES)
            .filter(
              (source) =>
                rbiSources.includes(source.id) || residency === ResidencyStatus.NRI
            )
            .map(
              (source) /*html*/`
            <div class="source-citation">
              <div>
                <strong>${source.title}</strong><br/>
                <em>Issuing Authority:</em> ${source.authority}<br/>
                <em>Effective Date:</em> ${source.effectiveDate || 'Not specified'}<br/>
                <em>Last Verified:</em> ${source.lastVerified}<br/>
                <a href="${source.canonicalUrl || '#'}" target="_blank" rel="noopener noreferrer">
                  View official source
                </a>
              </div>
              ${source.reviewerNotes
                ? `<p><em>Reviewer note: ${source.reviewerNotes}</em></p>`
                : ''}
              ${source.versionHistory && source.versionHistory.length > 0
                ? `<p><em>Version history: ${source.versionHistory
                    .map(
                      (v) =>
                        `v${v.version} (${v.date}): ${v.changes}`
                    )
                    .join('; ')}</em></p>`
                : ''}
              ${isSourceStale(source.lastVerified)
                ? `<p class="stale-warning"><em>⚠ Source is stale (>90 days since last verification)</em></p>`
                : ''}
            </div>
          `
            )
            .join('')}
          `
            : ''}
          
          ${/* Destination Country Sources Section */`
          const destSources = getApplicableDestinationSources(countryCode, purpose);
          if (destSources.length > 0) {
            /*html*/`
          <h4>Destination Country Regulations</h4>
          ${destSources
            .map(
              (sourceId) => {
                const source = DESTINATION_SOURCES[sourceId];
                if (!source) return '';
                const freshness = isSourceStale(source.lastVerified)
                  ? ` (stale: ${Math.floor(
                      (new Date().getTime() - new Date(source.lastVerified).getTime()) /
                        (1000 * 60 * 60 * 24)
                    )} days)`
                  : '';
                return /*html*/`
              <div class="source-citation">
                <div>
                  <strong>${source.title}</strong><br/>
                  <em>Issuing Authority:</em> ${source.authority}<br/>
                  <em>Effective Date:</em> ${source.effectiveDate || 'Not specified'}<br/>
                  <em>Last Verified:</em> ${source.lastVerified}${freshness}<br/>
                  <a href="${source.canonicalUrl || '#'}" target="_blank" rel="noopener noreferrer">
                    View official source
                  </a>
                </div>
                ${source.reviewerNotes
                  ? `<p><em>Reviewer note: ${source.reviewerNotes}</em></p>`
                  : ''}
                ${source.versionHistory && source.versionHistory.length > 0
                  ? `<p><em>Version history: ${source.versionHistory
                      .map(
                        (v) =>
                          `v${v.version} (${v.date}): ${v.changes}`
                      )
                      .join('; ')}</em></p>`
                  : ''}
                ${isSourceStale(source.lastVerified)
                  ? `<p class="stale-warning"><em>⚠ Source is stale (>90 days since last verification)</em></p>`
                  : ''}
              </div>
              `
              }
            )
            .join('')}
            `
          }
          }
          `
          }
          
          ${/* Bank Policy Sources Section */`
          if (bankSources.length > 0) {
            /*html*/`
          <h4>Bank / Provider Policies</h4>
          ${bankSources
            .map(
              (sourceId) => {
                const source = BANK_POLICY_SOURCES[sourceId];
                if (!source) return '';
                return /*html*/`
              <div class="source-citation">
                <div>
                  <strong>${source.title}</strong><br/>
                  <em>Authority:</em> ${source.authority}<br/>
                  <a href="${source.canonicalUrl || '#'}" target="_blank" rel="noopener noreferrer">
                    View policy
                  </a>
                </div>
                ${source.notes ? `<p>${source.notes}</p>` : ''}
                ${source.reviewerNotes
                  ? `<p><em>Reviewer note: ${source.reviewerNotes}</em></p>`
                  : ''}
              </div>
              `
              }
            )
            .join('')}
            `
          }
          }
          `
          }
          
          ${unknownRules.length > 0
            ? /*html*/`
          <section class="unknown-rules">
            <h3>⚠ Unknown or Changing Rules</h3>
            ${unknownRules
              .map(
                (rule) /*html*/`
              <div class="unknown-rule">
                <strong>Rule:</strong> ${rule.rule}<br/>
                <strong>Impact:</strong> ${rule.impact} ${'
'.repeat(rule.impact === 'high' ? '★' : rule.impact === 'medium' ? '☆' : '‧')}
                <strong>Suggestion:</strong> ${rule.suggestion}
              </div>
              `
              )
              .join('')}
            <p><em>These rules were not found in official sources. Consult your bank for confirmation.</em></p>
          </section>
          `
            : ''}
        </section>
        `
          : ''}

        ${evidenceRequirements.requiredEvidence.length > 0 || evidenceRequirements.optionalEvidence.length > 0
          ? /*html*/`
        <section class="evidence-requirements">
          <h3>Evidence & Documentation</h3>
          <p>Documents you may need to provide or keep on record:</p>
          
          ${evidenceRequirements.requiredEvidence
            .map(
              (item) /*html*/`
            <div class="evidence-item mandatory">
              <strong>${item.evidenceType}</strong>: ${item.description}
              ${item.source
                ? `<span class="source-note">(${item.source.title})</span>`
                : ''}
            </div>
            `
            )
            .join('')}
          
          ${evidenceRequirements.optionalEvidence
            .map(
              (item) /*html*/`
            <div class="evidence-item optional">
              <strong>${item.evidenceType}</strong>: ${item.description}
              ${item.source
                ? `<span class="source-note">(${item.source.title})</span>`
                : ''}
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
        `
          : ''}
      </div>
      `}

      ${staleSources.length > 0
        ? /*html*/`
        <div class="stale-content-warning">
          <h3>⚠ Freshness Warning</h3>
          <p>Some official sources have not been verified in over 90 days:</p>
          <ul>
            ${staleSources
              .map(
                (s) /*html*/`
              <li>${s.title}: ${s.daysStale}+ days since last verification</li>
              `
              )
              .join('')}
          </ul>
          <p><em>Verify with official sources or your bank before relying on this guidance.</em></p>
        </div>
        `
        : ''}
    </div>
  `;
}

/**
 * Renders a simplified guidance summary for mobile/low-bandwidth access
 */
export function GuidanceSummary({
  residency,
  countryCode,
  purpose,
}) {
  const country = Object.values(Country).find((c) => c.code === countryCode);
  const isCountrySupported = !!country;

  if (!isCountrySupported) {
    return /*html*/`
      <div class="error-summary">
        <h3>Unsupported Country</h3>
        <p>No guidance available for this country/purpose combination.</p>
        <p>Contact your bank for country-specific requirements.</p>
      </div>
    `;
  }

  const rbiSources = getApplicableRBISources(purpose);
  const rbiApplicable = rbiSources.length > 0 && residency !== ResidencyStatus.NRI;
  const applicableSources = rbiApplicable
    ? rbiSources
        .map(
          (id) => {
            const s = RBI_SOURCES[id];
            return s ? `${s.title} (${s.effectiveDate})` : '';
          }
        )
        .filter(Boolean)
        .join(', ')
    : 'General LRS guidelines';

  return /*html*/`
    <div class="guidance-summary">
      <h3>Remittance Guidance</h3>
      <p><strong>Purpose:</strong> ${purpose}</p>
      <p><strong>Residency:</strong> ${residency}</p>
      <p><strong>Destination:</strong> ${country ? country.name : 'Unknown'}</p>
      <p><strong>Applicable Rules:</strong> ${applicableSources}</p>
      ${rbiApplicable
        ? '<p><em>RBI LRS limit: USD 250,000 per financial year per individual</em>'
        : ''}
      <a href="#" class="details-link" onclick="event.preventDefault(); showFullGuidance()">View Details</a>
    </div>
  `;
}
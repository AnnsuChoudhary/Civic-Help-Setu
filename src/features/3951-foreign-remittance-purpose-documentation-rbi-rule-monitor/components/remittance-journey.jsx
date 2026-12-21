/**
 * Main remittance journey component for Foreign Remittance Purpose monitor (#3951)
 *
 * User journey:
 * 1. User selects residency status (Indian resident, NRI, PIO, Foreign resident)
 * 2. User selects destination country
 * 3. User selects transfer purpose (education, medical, family maintenance, gift, etc.)
 * 4. System provides scoped guidance with official source links
 * 5. User can generate printable checklists, export timelines
 *
 * Key behaviours:
 * - Country- and purpose-aware routing with explicit unknown-rule handling
 * - Distinguishes RBI/FEMA requirements from bank-specific processes
 * - Flags uncertain/ changing requirements instead of assuming
 * - UI does not promise bank approval, pension eligibility, or tax outcomes
 * - Sensitive financial details excluded from public URLs, analytics, and logs
 * - Validate locally; never request passwords, OTPs, PINs, or full account credentials
 */

import { useState, useCallback } from 'react';
import { RESIDENCY_STATUS, COUNTRY, TRANSACTION_PURPOSE } from '../../data/models/remittance-models';
import {
  INDIAN_RESIDENT_SCENARIOS,
  NRI_SCENARIOS,
  DESTINATION_COUNTRY_SCENARIOS,
  CONFLICT_SCENARIOS,
  ERROR_SCENARIOS,
} from '../../data/fixtures/test-fixtures';
import CountrySelector from '../country-selector/country-selector.jsx';
import PurposeSelector from '../purpose-selector/purpose-selector.jsx';
import GuidanceDisplay from '../guidance-display/guidance-display.jsx';
import { useCountrySelector } from '../country-selector/country-selector.jsx';
import { usePurposeSelector } from '../purpose-selector/purpose-selector.jsx';

function RemittanceJourney() {
  // ============================================================
  // State management
  // ============================================================

  // Residency status state
  const [residency, setResidency] = useState(RESIDENCY_STATUS.INDIAN_RESIDENT);
  const [isResidencyMenuOpen, setIsResidencyMenuOpen] = useState(false);

  // Country state
  const [country, setCountry] = useState(COUNTRY.INDIA);
  const countrySelectorHook = useCountrySelector(COUNTRY.INDIA);

  // Purpose state
  const [purpose, setPurpose] = useState(TRANSACTION_PURPOSE.EDUCATION);
  const purposeSelectorHook = usePurposeSelector(TRANSACTION_PURPOSE.EDUCATION);

  // Guidance display state
  const [showGuidance, setShowGuidance] = useState(false);

  // ============================================================
  // Handle residency selection
  // ============================================================

  const handleResidencySelect = useCallback(
    (status) => {
      setResidency(status);
      setIsResidencyMenuOpen(false);
    },
    [setResidency]
  );

  const toggleResidencyMenu = useCallback(() => setIsResidencyMenuOpen(!isResidencyMenuOpen), [setIsResidencyMenuOpen]);

  // ============================================================
  // Handle country selection
  // ============================================================

  const handleCountrySelect = useCallback(
    (countryValue) => {
      setCountry(countryValue);
    },
    [setCountry]
  );

  // ============================================================
  // Handle purpose selection
  // ============================================================

  const handlePurposeSelect = useCallback(
    (purposeValue) => {
      setPurpose(purposeValue);
    },
    [setPurpose]
  );

  const togglePurposeMenu = useCallback(() => {
    purposeSelectorHook.setIsMenuOpen(!purposeSelectorHook.isMenuOpen);
  }, [purposeSelectorHook]);

  // ============================================================
  // Generate guidance when residency, country, or purpose changes
  // ============================================================

  const guidance = {
    residency,
    country,
    purpose,
  };

  // ============================================================
  // Print checklist handler
  // ============================================================

  const handlePrintChecklist = useCallback(() => {
    const printWindow = window.open('', '', 'height=400,width=600');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Remittance Guidance Checklist</title>
            <style>
              body { font-family: system-ui, sans-serif; padding: 20px; }
              h1 { color: #333; }
              .checklist-item { margin: 10px 0; }
              .note { color: #666; font-size: 0.9em; }
            </style>
          </head>
          <body>
            <h1>Remittance Guidance Checklist</h1>
            <p><strong>Residency:</strong> ${residency === RESIDENCY_STATUS.INDIAN_RESIDENT ? 'Indian Resident' : residency === RESIDENCY_STATUS.NON_RESIDENT_INDIAN ? 'NRI' : 'Foreign Resident'}</p>
            <p><strong>Country:</strong> ${country === COUNTRY.INDIA ? 'India' : country === COUNTRY.USA ? 'United States' : country === COUNTRY.UK ? 'United Kingdom' : country}</p>
            <p><strong>Purpose:</strong> ${purpose === TRANSACTION_PURPOSE.EDUCATION ? 'Education' : purpose === TRANSACTION_PURPOSE.MEDICAL_EXPENSES ? 'Medical Expenses' : purpose === TRANSACTION_PURPOSE.FAMILY_MAINTENANCE ? 'Family Maintenance' : purpose === TRANSACTION_PURPOSE.GIFT ? 'Gift' : purpose}</p>
            <p class="note">This is a generated checklist. Verify all requirements with your authorised dealer or regulatory authority before proceeding.</p>
            <ul>
              ${INDIA_RESIDENT_SCENARIOS[purpose]
                ? INDIAN_RESIDENT_SCENARIOS[purpose].requiredEvidence.map((e) => `<li class="checklist-item">• ${e}</li>`).join('')
                : '<li class="checklist-item">• Check with your bank for required documentation</li>'}
            </ul>
            <p class="note">⚠️ This guidance is informational only. Does not constitute bank approval, pension eligibility, or tax advice.</p>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  }, [residency, country, purpose]);

  // ============================================================
  // Export timeline handler
  // ============================================================

  const handleExportTimeline = useCallback(() => {
    const timelineData = {
      generatedAt: new Date().toISOString(),
      residency,
      country,
      purpose,
      rules: [],
    };

    // Add RBI source if applicable
    if (guidance.authority === AUTHORITY.RBI || guidance.authority === AUTHORITY.FEMA) {
      timelineData.rules.push({
        authority: 'RBI/FEMA',
        source: 'Liberalised Remittance Scheme',
        effectiveDate: '2024-07-01',
        lastVerified: new Date().toISOString(),
      });
    }

    // Add destination country source if applicable
    if (country && DESTINATION_COUNTRY_SCENARIOS[country]) {
      const destScenario = DESTINATION_COUNTRY_SCENARIOS[country];
      timelineData.rules.push({
        authority: destScenario.authority,
        source: destScenario.title,
        effectiveDate: destScenario.effectiveDate,
        lastVerified: destScenario.lastVerified,
      });
    }

    // Trigger download
    const blob = new Blob([JSON.stringify(timelineData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `remittance-timeline-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [residency, country, purpose]);

  // ============================================================
  // Render
  // ============================================================

  return (
    <div className="remittance-journey" aria-label="Foreign Remittance Purpose Journey">
      <header className="journey-header">
        <h1 className="journey-title">Foreign Remittance Purpose Monitor</h1>
        <p className="journey-subtitle">
          Select your residency status, destination country, and transfer purpose to
          receive scoped guidance on required documentation and official regulations.
        </p>
      </header>

      {/* Residency selector */}
      <section className="residency-selector">
        <button
          className="residency-button"
          onClick={toggleResidencyMenu}
          aria-haspopup="listbox"
          aria-controls="residency-listbox"
          aria-expanded={isResidencyMenuOpen}
        >
          {residency === RESIDENCY_STATUS.INDIAN_RESIDENT
            ? 'Indian Resident'
            : residency === RESIDENCY_STATUS.NON_RESIDENT_INDIAN
              ? 'NRI'
              : residency === RESIDENCY_STATUS.PERSON_OF_INDIAN_ORIGIN
                ? 'PIO'
                : 'Foreign Resident'}
        </button>

        {isResidencyMenuOpen && (
          <div
            className="residency-dropdown"
            id="residency-listbox"
            role="dialog"
            aria-label="Select residency status"
          >
            <ul role="listbox">
              <li
                role="option"
                tabIndex={0}
                className="residency-item"
                onClick={() => handleResidencySelect(RESIDENCY_STATUS.INDIAN_RESIDENT)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleResidencySelect(RESIDENCY_STATUS.INDIAN_RESIDENT); } }}
              >
                Indian Resident
              </li>
              <li
                role="option"
                tabIndex={0}
                className="residency-item"
                onClick={() => handleResidencySelect(RESIDENCY_STATUS.NON_RESIDENT_INDIAN)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleResidencySelect(RESIDENCY_STATUS.NON_RESIDENT_INDIAN); } }}
              >
                Non-Resident Indian (NRI)
              </li>
              <li
                role="option"
                tabIndex={0}
                className="residency-item"
                onClick={() => handleResidencySelect(RESIDENCY_STATUS.PERSON_OF_INDIAN_ORIGIN)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleResidencySelect(RESIDENCY_STATUS.PERSON_OF_INDIAN_ORIGIN); } }}
              >
                Person of Indian Origin (PIO)
              </li>
              <li
                role="option"
                tabIndex={0}
                className="residency-item"
                onClick={() => handleResidencySelect(RESIDENCY_STATUS.FOREIGN_RESIDENT)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleResidencySelect(RESIDENCY_STATUS.FOREIGN_RESIDENT); } }}
              >
                Foreign Resident
              </li>
            </ul>
          </div>
        )}
      </section>

      {/* Country selector */}
      <CountrySelector
        initialCountry={country}
        onCountryChange={handleCountrySelect}
        showUnsupportedWarning={!SUPPORTED_COUNTRIES.has(country)}
      />

      {/* Purpose selector */}
      <PurposeSelector
        initialPurpose={purpose}
        onPurposeChange={handlePurposeSelect}
        showGuidanceIndicators={true}
      />

      {/* Guidance display */}
      {showGuidance && (
        <GuidanceDisplay
          residency={residency}
          country={country}
          purpose={purpose}
          onSourceClick={() => setShowSources(!showSources)}
          onPrintChecklist={handlePrintChecklist}
          onExportTimeline={handleExportTimeline}
        />
      )}

      {/* Action bar */}
      <footer className="journey-footer">
        <button
          className="journey-button primary"
          onClick={() => setShowGuidance(true)}
          aria-label="View remittance guidance"
        >
          View Guidance
        </button>
        <button
          className="journey-button secondary"
          onClick={handlePrintChecklist}
          aria-label="Print checklist"
          disabled={!showGuidance}
        >
          🖨️ Print Checklist
        </button>
        <button
          className="journey-button secondary"
          onClick={handleExportTimeline}
          aria-label="Export timeline"
          disabled={!showGuidance}
        >
          📅 Export Timeline
        </button>
      </footer>
    </div>
  );
}

export default RemittanceJourney;

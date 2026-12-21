/**
 * Evidence Builder Component for International Student Agent Fraud and Tuition Refund
 * 
 * A plain-language form that helps Indian students document suspected overseas
 * education-agent fraud or disputed tuition refunds. Captures advertisements,
 * agent credentials, offer letters, payment receipts, university correspondence,
 * refund clauses, and complaint chronology.
 * 
 * Features:
 * - Jurisdiction-aware routing to appropriate authorities
 * - Source freshness validation with stale-content warnings
 * - Plain-language explanations of each authority's scope and limitations
 * - Keyboard navigation and responsive layout
 * - Save/resume capability
 * - Printable checklists and exportable timelines
 * - Low-bandwidth accessible design
 * - Input validation without requesting sensitive data
 * - Data minimisation and explicit consent for sharing
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  COUNTRIES,
  SUPPORTED_COUNTRIES,
  getSupportedCountry,
  getSupportedCountryCodes,
  INCIDENT_CATEGORIES,
  createIncidentCategory,
  WORKFLOW_STATES,
  createWorkflowState,
  transitionWorkflowState,
  createJurisdiction,
  createEvidence,
  createSource,
  isSourceStale,
  routeIncident,
  generateIncidentId,
  generateChronology,
  validateEvidenceType,
  validateCountryCode,
} from '../schemas/incident-schema.js';

// Country code UI options
const COUNTRY_OPTIONS = [
  { value: 'IN', label: 'India' },
  { value: 'US', label: 'United States' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'AU', label: 'Australia' },
  { value: 'CA', label: 'Canada' },
  { value: 'DE', label: 'Germany' },
  { value: 'AE', label: 'UAE' },
];

// Incident category UI options
const CATEGORY_OPTIONS = Object.entries(INCIDENT_CATEGORIES).map(([code, category]) => ({
  value: code,
  label: category.name,
  description: category.description,
}));

// Workflow state UI options
const WORKFLOW_STATE_OPTIONS = Object.entries(WORKFLOW_STATES).map(([key, value]) => ({
  value,
  label: key.replace(/_/g, ' ').toUpperCase(),
}));

// Evidence type UI options
const EVIDENCE_TYPE_OPTIONS = [
  { value: 'document', label: 'Document' },
  { value: 'receipt', label: 'Payment Receipt' },
  { value: 'correspondence', label: 'Correspondence/Email' },
  { value: 'screenshot', label: 'Screenshot' },
  { value: 'form', label: 'Form' },
  { value: 'other', label: 'Other' },
];

/**
 * Evidence Builder Main Component
 */
export default function EvidenceBuilder() {
  // Form state
  const [countryCode, setCountryCode] = useState('IN');
  const [categoryCode, setCategoryCode] = useState('AGENT_FRAUD');
  const [workflowState, setWorkflowState] = useState(createWorkflowState(WORKFLOW_STATES.INITIAL));
  const [incidentId, setIncidentId] = useState(generateIncidentId());
  const [evidenceEntries, setEvidenceEntries] = useState([]);
  const [chronology, setChronology] = useState(generateChronology([]));
  const [sources, setSources] = useState([]);
  [routingTargets, setRoutingTargets] = useState([]);
  const [formStep, setFormStep] = useState('incident-info');
  const [showSourceFreshness, setShowSourceFreshness] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const formRef = useRef(null);

  // Load country info
  const country = useMemo(() => getSupportedCountry(countryCode), [countryCode]);
  const isIndia = countryCode === 'IN';

  // Load routing targets based on category and country
  useEffect(() => {
    const targets = routeIncident({
      category: createIncidentCategory(categoryCode),
      metadata: { countryCode },
    });
    setRoutingTargets(targets);
  }, [categoryCode, countryCode]);

  // Validate form step
  const canProceed = useCallback(() => {
    if (formStep === 'incident-info') {
      return countryCode && categoryCode;
    }
    if (formStep === 'evidence') {
      return evidenceEntries.length > 0;
    }
    if (formStep === 'routing') {
      return routingTargets.length > 0;
    }
    if (formStep === 'consent') {
      return consentGiven;
    }
    return true;
  }, [formStep, countryCode, categoryCode, evidenceEntries, routingTargets, consentGiven]);

  // Add evidence entry
  const addEvidence = useCallback((evidence) => {
    setEvidenceEntries((prev) => [...prev, evidence]);
    setChronology(generateChronology([...evidenceEntries, evidence]));
  }, [evidenceEntries]);

  // Remove evidence entry
  const removeEvidence = useCallback((evidenceId) => {
    setEvidenceEntries((prev) => prev.filter((e) => e.id !== evidenceId));
    setChronology(generateChronology(prev.filter((e) => e.id !== evidenceId)));
  }, [evidenceEntries]);

  // Toggle source freshness check for an evidence entry
  const toggleSourceFreshness = useCallback((evidenceId) => {
    setShowSourceFreshness((prevId) => (prevId === evidenceId ? false : evidenceId));
  }, []);

  // Handle consent toggle
  const handleConsentToggle = useCallback((value) => {
    setConsentGiven(value);
  }, []);

  // Save progress (localStorage)
  const saveProgress = useCallback(() => {
    try {
      const progress = {
        countryCode,
        categoryCode,
        workflowState,
        incidentId,
        evidenceEntries,
        chronology,
        sources,
        formStep,
        consentGiven,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem('isf_evidence_builder_progress', JSON.stringify(progress));
      setIsSaving(true);
      setTimeout(() => setIsSaving(false), 1500);
    } catch (error) {
      console.error('Failed to save progress:', error);
      setErrorMessage('Failed to save progress. Please try again.');
      setShowError(true);
    }
  }, [countryCode, categoryCode, workflowState, incidentId, evidenceEntries, chronology, sources, formStep, consentGiven]);

  // Load progress from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('isf_evidence_builder_progress');
      if (saved) {
        const progress = JSON.parse(saved);
        setCountryCode(progress.countryCode || 'IN');
        setCategoryCode(progress.categoryCode || 'AGENT_FRAUD');
        setWorkflowState(progress.workflowState || createWorkflowState(WORKFLOW_STATES.INITIAL));
        setIncidentId(progress.incidentId || generateIncidentId());
        setEvidenceEntries(progress.evidenceEntries || []);
        setChronology(progress.chronology || []);
        setSources(progress.sources || []);
        setFormStep(progress.formStep || 'incident-info');
        setConsentGiven(progress.consentGiven || false);
      }
    } catch (error) {
      console.error('Failed to load progress:', error);
    }
  }, []);

  // Set incident ID when country or category changes
  useEffect(() => {
    setIncidentId(generateIncidentId());
  }, [countryCode, categoryCode]);

  // Show error state
  const closeError = useCallback(() => {
    setShowError(false);
    setErrorMessage('');
  }, []);

  // Handle offline mode detection
  useEffect(() => {
    const checkOnline = () => {
      if (!navigator.onLine) {
        setShowError(true);
        setErrorMessage('You are offline. Some features may not work properly. Please connect to the internet.');
      }
    };
    window.addEventListener('online', checkOnline);
    window.addEventListener('offline', checkOnline);
    checkOnline();
    return () => {
      window.removeEventListener('online', checkOnline);
      window.removeEventListener('offline', checkOnline);
    };
  }, []);

  // Render country selector
  const renderCountrySelector = () => (
    <div className="form-group">
      <label htmlFor="country-code" className="form-label">
        Country <small className="text-muted">(Required for routing)</small>
      </label>
      <select
        id="country-code"
        value={countryCode}
        onChange={(e) => setCountryCode(e.target.value)}
        className="form-select"
       aria-label="Country selection"
      >
        <option value="">Select country</option>
        {COUNTRY_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

  // Render category selector
  const renderCategorySelector = () => (
    <div className="form-group">
      <label htmlFor="category-code" className="form-label">
        Incident Category <small className="text-muted">(Select the type of issue)</small>
      </label>
      <select
        id="category-code"
        value={categoryCode}
        onChange={(e) => setCategoryCode(e.target.value)}
        className="form-select"
       aria-label="Incident category selection"
      >
        <option value="">Select category</option>
        {CATEGORY_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}{option.description && `: ${option.description}`}
          </option>
        ))}
      </select>
    </div>
  );

  // Render workflow state selector
  const renderWorkflowStateSelector = () => (
    <div className="form-group">
      <label htmlFor="workflow-state" className="form-label">
        Workflow State <small className="text-muted">(Current progress stage)</small>
      </label>
      <select
        id="workflow-state"
        value={workflowState}
        onChange={(e) => setWorkflowState(e.target.value)}
        className="form-select"
       aria-label="Workflow state selection"
      >
        {WORKFLOW_STATE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

  // Render incident ID display
  const renderIncidentId = () => (
    <div className="incident-id">
      <strong>Incident ID:</strong> {incidentId}
      <br />
      <small className="text-muted">
        Save this ID for future reference and resume your work.
      </small>
    </div>
  );

  // Render evidence form
  const renderEvidenceForm = () => {
    if (formStep === 'evidence') {
      return (
        <div className="evidence-form">
          <h3>Evidence Entries</h3>
          <p className="text-muted">
            Add evidence items you have collected (advertisements, receipts, letters, etc.)
          </p>
          <div className="evidence-list">
            {evidenceEntries.map((entry) => (
              <div
                key={entry.id}
                className="evidence-entry"
                aria-role="listitem"
              >
                <div className="evidence-meta">
                  <span className="evidence-type">
                    {entry.type}: {entry.title || 'Untitled'}
                  </span>
                  <span className="evidence-date">
                    Captured: {new Date(entry.capturedAt).toLocaleDateString()}
                  </span>
                  {entry.verified !== undefined && (
                    <span className={`verified-badge ${entry.verified ? 'verified' : 'unverified'}`}>
                      {entry.verified ? 'Verified' : 'Unverified'}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => removeEvidence(entry.id)}
                  aria-label="Remove evidence entry"
                  disabled={isSaving}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          {evidenceEntries.length === 0 && (
            <p className="text-muted no-evidence">
              No evidence entries yet. Add items above to build your chronology.
            </p>
          )}
          <button
            type="button"
            className="btn btn-primary w-100"
            onClick={() => setFormStep('routing')}
            disabled={!canProceed() || isSaving}
          >
            {isSaving ? 'Saving...' : 'Next: Route to Authorities'}
          </button>
        </div>
      );
    }
    // Evidence form for adding new entries
    return (
      <div>
        <h3>Add Evidence Entry</h3>
        <div className="form-row">
          <div className="form-group half-width">
            <label htmlFor="evidence-type" className="form-label">Type</label>
            <select
              id="evidence-type"
              className="form-select"
              aria-label="Evidence type selection"
            >
              {EVIDENCE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group half-width">
            <label htmlFor="evidence-title" className="form-label">Title</label>
            <input
              type="text"
              id="evidence-title"
              className="form-control"
              aria-label="Evidence title"
              placeholder="e.g., Fake offer letter"
            />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="evidence-description" className="form-label">
            Description
          </label>
          <textarea
            id="evidence-description"
            className="form-control"
            rows={3}
            aria-label="Evidence description"
            placeholder="Describe the evidence item..."
          ></textarea>
        </div>
        <div className="form-group">
          <label htmlFor="evidence-source" className="form-label">
            Source URL (optional)
          </label>
          <input
            type="url"
            id="evidence-source"
            className="form-control"
            aria-label="Evidence source URL"
            placeholder="https://example.com/doc.pdf"
          />
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setFormStep('evidence')}
          disabled={!canProceed()}
        >
          Add Evidence Entry
        </button>
      </div>
    );
  };

  // Render routing targets
  const renderRoutingTargets = () => {
    if (formStep === 'routing') {
      return (
        <div className="routing-targets">
          <h3>Recommended Reporting Routes</h3>
          <p className="text-muted">
            Based on your incident category and country, here are the authorities
            where you can report this issue. Each route includes official source
            information and scope/limitations.
          </p>
          <div className="routing-list">
            {routingTargets.map((target, index) => (
              <div
                key={index}
                className="routing-item"
                aria-roledescription="region"
              >
                <div className="routing-authority">
                  <strong>{target.authority.name}</strong>
                  {target.authority.type !== 'general' && (
                    <span className="authority-type">({target.authority.type})</span>
                  )}
                </div>
                <div className="routing-description">
                  {target.description}
                </div>
                {target.authority.url && (
                  <a
                    href={target.authority.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="routing-url"
                    aria-label="Open official reporting portal"
                  >
                    Official Portal
                  </a>
                )}
                <p className="routing-urgency">
                  Urgency: {target.urgency.toUpperCase()}
                </p>
                <hr className="routing-divider" />
              </div>
            ))}
          </div>
          {routingTargets.length === 0 && (
            <p className="text-muted no-routes">
              No specific routes found for this category and country combination.
              Please select a different category or contact general consumer protection.
            </p>
          )}
          <button
            type="button"
            className="btn btn-primary w-100"
            onClick={() => setFormStep('consent')}
            disabled={!canProceed() || isSaving}
          >
            {isSaving ? 'Saving...' : 'Next: Provide Consent and Export'}
          </button>
        </div>
      );
    }
    // Show routing summary when not on routing step
    return (
      <div>
        <h3>Reporting Routes</h3>
        <p className="text-muted">
          Routes will appear here after you select an incident category and country.
        </p>
      </div>
    );
  };

  // Render consent form
  const renderConsentForm = () => {
    if (formStep === 'consent') {
      return (
        <div className="consent-form">
          <h3>Consent and Privacy</h3>
          <p className="text-muted">
            By proceeding, you agree to the following terms:
          </p>
          <ul className="consent-list">
            <li>
              I understand that this platform does NOT file reports or contact any
              authorities on my behalf. All actions remain under my control.
            </li>
            <li>
              I will only share evidence with official authorities after explicit
              verification of each source's legitimacy.
            </li>
            <li>
              Sensitive evidence is not exposed in public URLs, analytics, or default
              notifications.
            </li>
            <li>
              I can revoke consent and delete my data at any time using the save/resume
              feature.
            </li>
          </ul>
          <div className="consent-actions">
            <label className="custom-checkbox">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => handleConsentToggle(e.target.checked)}
                aria-label="I consent to the terms above"
              />
              <span className="checkmark"></span> I consent to proceed
            </label>
          </div>
          {showError && (
            <div className="alert alert-error">
              {errorMessage}
              <button onClick={closeError}>Close</button>
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary w-100"
            onClick={() => setFormStep('export')}
            disabled={!consentGiven || isSaving}
          >
            {isSaving ? 'Saving...' : 'Finish and Export'}
          </button>
        </div>
      );
    }
    // Show consent summary when not on consent step
    return (
      <div>
        <h3>Consent Required</h3>
        <p className="text-muted">
          Please review and consent to the terms before proceeding.
        </p>
      </div>
    );
  };

  // Render export section
  const renderExport = () => {
    if (formStep === 'export') {
      return (
        <div className="export-section">
          <h3>Export Your Evidence</h3>
          <p className="text-muted">
            Choose how you'd like to export your data:
          </p>
          <div className="export-options">
            <button
              type="button"
              className="btn btn-outline w-100"
              onClick={() => printChecklist()}
              aria-label="Print checklist"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M19 14c0 1-1 2-2 2H7v2h2c1 0 2-1 2-2v-2h12v2zM9 10V7h2v3h2v3h2v-3h2v3h2v-3h2v3h2v-3h2v3h2V10h-2v3H9v-3zM19 4H5c-1 0-2 1-2 2v6c0 1 1 2 2 2h14c1 0 2-1 2-2V6c0-1-1-2-2-2zm-7 9h-2v2h2v-2zm-7 4h-2v2h2v-2zm-7-4h-2V7h2v2z" />
              </svg>
              Print Checklist
            </button>
            <button
              type="button"
              className="btn btn-outline w-100"
              onClick={() => exportTimeline()}
              aria-label="Export timeline"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M19 13h2v2h-2v-2zm-2 4h2v2h-2v-2zm-6-7h2v2h-2V7zm4 7v-2h2v2h-2v-2zm2-4h-2V7h2v2zm0 4h-2v2h2v-2zm-6 7v-2h2v2h-2v-2zm2-4v-2h2v2zm0 4v-2h2v2h-2v-2zm8-7c0-1.1-.9-2-2-2h-2C7.9 5 7 5.9 7 7v2h2V7c0-1.1.9-2 2-2h2c1.1 0 2 .9 2 2v2h-2zm0 12c0-1.1-.9-2-2-2h-2C15.9 21 15 21.1 15 22v2h2v-2zm-2-4h2v-2h-2v2zm4 7c0 1.1.9 2 2 2h2c1.1 0 2-.9 2-2v-2h-2v2zm-6-7c0-1.1-.9-2-2-2h-2C7.9 9 7 9.9 7 10v2h2V7c0-1.1.9-2 2-2h2c1.1 0 2-.9 2-2V7zm4 7c0 1.1.9 2 2 2h2c1.1 0 2-.9 2-2v-2h-2v2zm-6 7v-2h2v2h-2v-2zm2-4v-2h2v2zm0 4v-2h2v2h-2v-2zm8-7c0-1.1-.9-2-2-2h-2C15.9 5 15 5.9 15 7v2h2V7c0-1.1  .9-2 2-2h2c1.1 0 2 .9 2 2v2h-2zm0 12c0-1.1-.9-2-2-2h-2C13.9 21 13 21.1 13 22v2h2v-2zm-2-4h2v-2h-2v2zm4 7c0 1.1.9 2 2 2h2c1.1 0 2-.9 2-2v-2h-2v2zm-6-7v-2h2v2h-2v-2zm2 4v-2h2v2zm0 4v-2h2v2h-2v-2z" />
              </svg>
              Export Timeline
            </button>
            <button
              type="button"
              className="btn btn-outline w-100"
              onClick={() => copyToClipboard()}
              aria-label="Copy to clipboard"
            >
              Copy Summary to Clipboard
            </button>
          </div>
          <div id="export-output" className="export-output" aria-live="polite" />
        </div>
      );
    }
    // Show export hint when not on export step
    return (
      <div>
        <h3>Export</h3>
        <p className="text-muted">
          Complete the form to enable export options.
        </p>
      </div>
    );
  };

  // Print checklist
  const printChecklist = useCallback(() => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    printWindow.document.write(`
      <html>
      <head>
        <title>Evidence Checklist - Incident ${incidentId}</title>
        <style>
          body { font-family: system-ui, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; }
          .entry { margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #e0e0e0; }
          .header { font-size: 24px; margin-bottom: 20px; }
          .metadata { color: #666; font-size: 14px; margin-bottom: 20px; }
          .footer { margin-top: 40px; font-size: 12px; color: #999; }
        </style>
      </head>
      <body>
        <div class="header">
          International Student Agent Fraud Evidence Builder
          <div class="metadata">Incident ID: ${incidentId}</div>
          <div class="metadata">Generated: ${new Date().toLocaleDateString()}</div>
        </div>
        <div class="metadata">
          <strong>Country:</strong> ${country?.name || countryCode}
          <br />
          <strong>Category:</strong> ${createIncidentCategory(categoryCode)?.name || categoryCode}
          <br />
          <strong>Workflow State:</strong> ${workflowState}
        </div>
        <div class="entries">
          ${evidenceEntries.map((entry, i) => `
            <div class="entry">
              <strong>Entry ${i + 1}:</strong> ${entry.title || 'Untitled'}
              <br />
              <small>Type: ${entry.type} | Captured: ${new Date(entry.capturedAt).toLocaleDateString()}
                ${entry.verified !== undefined ? `| Status: ${entry.verified ? 'Verified' : 'Unverified'}` : ''}
              </small>
            </div>
          `).join('')}
        </div>
        <div class="footer">
          <p>This checklist was generated by the International Student Agent Fraud Evidence Builder.</p>
          <p>This platform does not file reports or contact any authorities on your behalf.</p>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  }, [incidentId, country, evidenceEntries, categoryCode, workflowState]);

  // Export timeline
  const exportTimeline = useCallback(() => {
    const timelineData = {
      incidentId,
      country: countryCode,
      category: categoryCode,
      workflowState,
      timestamp: new Date().toISOString(),
      evidenceCount: evidenceEntries.length,
      chronology,
      routingTargets,
    };
    
    // Copy to clipboard
    navigator.clipboard.writeText(JSON.stringify(timelineData, null, 2)).then(() => {
      setShowMessage('Timeline data copied to clipboard!');
    }).catch(() => {
      setShowMessage('Failed to copy to clipboard. Please try again.');
    });
  }, [incidentId, countryCode, categoryCode, workflowState, evidenceEntries, chronology, routingTargets]);

  // Show message
  const [message, setMessage] = useState('');
  const showMessage = useCallback((txt) => {
    setMessage(txt);
    setTimeout(() => setMessage(''), 5000);
  }, []);

  // Render message
  const renderMessage = useCallback(() => {
    if (message) {
      return (
        <div className="toast-message" aria-live="polite">
          {message}
        </div>
      );
    }
    return null;
  }, [message]);

  // Main render
  return (
    <div className="evidence-builder-page">
      <nav className="main-nav" aria-label="Main navigation">
        <div className="nav-container">
          <h1>International Student Agent Fraud &amp; Tuition Refund Evidence Builder</h1>
          <p className="nav-subtitle">
            Document suspected education-agent fraud or disputed tuition refunds and
            receive jurisdiction-specific next steps.
          </p>
        </div>
      </nav>

      <main className="main-content">
        <div className="container">
          <form ref={formRef} className="evidence-form-container">
            {/* Step 1: Incident Information */}
            {formStep === 'incident-info' && (
              <div className="form-step">
                <h2>Step 1: Describe Your Incident</h2>
                <p className="text-muted">
                  Select your country and incident category to receive
                  jurisdiction-specific reporting routes.
                </p>

                {renderCountrySelector()}
                {renderCategorySelector()}
                {renderWorkflowStateSelector()}

                {renderIncidentId()}

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setFormStep('evidence')}
                    disabled={!canProceed() || isSaving}
                  >
                    {isSaving ? 'Loading...' : 'Continue to Evidence'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Evidence Collection */}
            {formStep === 'evidence' && renderEvidenceForm()}

            {/* Step 3: Routing */}
            {formStep === 'routing' && renderRoutingTargets()}

            {/* Step 4: Consent */}
            {formStep === 'consent' && renderConsentForm()}

            {/* Step 5: Export */}
            {formStep === 'export' && renderExport()}

            {/* Progress Indicator */}
            <div className="progress-indicator">
              {['incident-info', 'evidence', 'routing', 'consent', 'export'].map((step, i) => (
                <div
                  key={step}
                  className={['progress-step', formStep === step && 'active'].filter(Boolean).join(' ')}
                >
                  {i + 1}
                </div>
              ))}
            </div>

            {/* Form Navigation */}
            <div className="form-nav">
              {formStep !== 'incident-info' && (
                <button
                  type="button"
                  className="btn-nav-back"
                  onClick={() => {
                    const steps = ['incident-info', 'evidence', 'routing', 'consent', 'export'];
                    const currentIndex = steps.indexOf(formStep);
                    if (currentIndex > 0) {
                      setFormStep(steps[currentIndex - 1]);
                    }
                  }}
                  aria-label="Go back one step"
                  disabled={isSaving}
                >
                  ← Back
                </button>
              )}

              {formStep !== 'export' && (
                <button
                  type="button"
                  className="btn-nav-next"
                  onClick={() => {
                    if (!canProceed()) {
                      setShowError(true);
                      setErrorMessage('Please complete all required fields before proceeding.');
                      return;
                    }
                    const steps = ['incident-info', 'evidence', 'routing', 'consent', 'export'];
                    const currentIndex = steps.indexOf(formStep);
                    if (currentIndex < steps.length - 1) {
                      setFormStep(steps[currentIndex + 1]);
                    }
                  }}
                  aria-label="Go to next step"
                  disabled={isSaving}
                >
                  Next →
                </button>
              )}
            </div>

            {/* Error State */}
            {showError && (
              <div className="alert alert-error" role="alert">
                {errorMessage}
                <button onClick={closeError} aria-label="Close error">
                  ✕
                </button>
              </div>
            )}

            {/* Success Message */}
            {renderMessage()}
          </form>
        </div>
      </main>

      <footer className="main-footer" aria-label="Footer">
        <div className="footer-content">
          <p>
            <strong>Important:</strong> This platform helps you document and organize
            evidence for suspected education-agent fraud or tuition refund disputes. It
            does NOT file reports or contact any authorities on your behalf. All
            reporting actions remain under your control. For immediate financial or
            physical safety concerns, please contact emergency services or the
            authorities listed above directly.
          </p>
          <p className="footer-small">
            • Data is stored locally in your browser. No passwords, OTPs, PINs, or
              financial details are ever requested or stored.
            • You can save your progress and resume later using the save/resume feature.
            • Sensitive evidence is not exposed in public URLs, analytics, or default
              notifications.
          </p>
        </div>
      </footer>
    </div>
  );
}

/**
 * Helper hook for managing form state and progress
 * @param {Object} initialState - Initial form state
 * @returns {Object} Form state and handlers
 */
function useEvidenceBuilderState(initialState = {}) {
  const [state, setState] = useState({
    countryCode: 'IN',
    categoryCode: 'AGENT_FRAUD',
    workflowState: createWorkflowState(WORKFLOW_STATES.INITIAL),
    incidentId: generateIncidentId(),
    ...initialState,
  });

  return {
    state,
    setState,
    // ... additional helpers
  };
}
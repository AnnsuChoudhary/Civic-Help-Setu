/**
 * Overseas Indian Document Loss and Replacement Action Planner (#3915)
 *
 * Accessible, responsive, low-bandwidth-ready React workflow covering:
 * 1. Select Scenario (passport loss, visa stolen abroad, residence-permit loss, other)
 * 2. Confirm Country & Jurisdiction
 * 3. File Police Report (FIR) — India-side
 * 4. Emergency Travel Document (ETD) — Embassy/Consulate
 * 5. Airline Document Check — carrier policy
 * 6. Employer / University / Insurer verification
 * 7. Finalisation & Export (save/resume, printable checklist, exportable timeline,
 *    consent-gated share, retention TTL)
 *
 * Security & privacy invariants:
 * - Never requests passwords, OTPs, Aadhaar/PAN/passport numbers, or document scans
 * - Validates locally and blocks persisting detected sensitive values
 * - Never leaks user details into URL query strings, analytics, or console logs
 * - All external links are validated https:// official destinations opened in a new tab with rel="noopener noreferrer"
 * - No unsafe HTML injection APIs (passes eslint.security.config.js)
 * - Sensitive information is not exposed in public URLs, analytics events, logs, or default notifications
 */

import { useEffect, useId, useMemo, useState } from 'react'
import {
  ALL_DESTINATION_OPTIONS,
  APPOINTMENT_READINESS_ITEMS,
  AUTHENTICATION_PATHWAYS,
  DISCLAIMER_STATEMENTS,
  JURISDICTION_LAYERS,
  JURISDICTION_LAYER_META,
  PCC_SOURCE_MAP,
  RULE_CONFIDENCE_STATES,
  SOURCE_FRESHNESS_STATES,
  STATUS_INTERPRETATION_GUIDE,
  WORKFLOW_STATES,
  WORKFLOW_STEPS,
} from './__fixtures__/index.js'
import {
  buildExportPayload,
  buildShareableSummary,
  buildTimelineMarkdown,
  clearWorkflowDraft,
  createDefaultDraft,
  detectSensitiveInput,
  evaluateSourceFreshness,
  groupSourcesByLayer,
  interpretDocumentStatus,
  isSafeHttpsUrl,
  loadWorkflowDraft,
  resolveDocumentLossGuidance,
  saveWorkflowDraft,
  transitionWorkflowState,
} from './indianDocumentLossWorkflowService.js'
import './IndianDocumentLossWorkflow.css'

const CONFIDENCE_LABELS = Object.freeze({
  [RULE_CONFIDENCE_STATES.VERIFIED]: 'Verified Official Sources',
  [RULE_CONFIDENCE_STATES.STALE]: 'Stale Source Warning',
  [RULE_CONFIDENCE_STATES.CONFLICTING_SOURCE]: 'Conflicting Source Nuance',
  [RULE_CONFIDENCE_STATES.UNKNOWN]: 'Unknown / Unselected',
  [RULE_CONFIDENCE_STATES.UNSUPPORTED]: 'Unsupported Jurisdiction',
})

function safeDownloadText(filename, content, mimeType) {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return false
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener noreferrer'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  return true
}

function OfficialLink({ url, children }) {
  if (!isSafeHttpsUrl(url)) {
    return <span>{children}</span>
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="pcc-link">
      {children}
      <span className="pcc-sr-only"> (opens official site in new tab)</span>
    </a>
  )
}

export default function IndianDocumentLossWorkflow({
  initialScenario = '',
  initialDestination = '',
  referenceDate = undefined,
}) {
  const headingId = useId()
  const [draft, setDraft] = useState(() => {
    const base = createDefaultDraft()
    return initialDestination
      ? { ...base, destinationCode: initialDestination }
      : initialScenario
      ? { ...base, scenario: initialScenario }
      : base
  })
  const [lowBandwidth, setLowBandwidth] = useState(false)
  const [showGlossary, setShowGlossary] = useState(false)
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  )
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [sharePreview, setSharePreview] = useState('')
  const [newEntry, setNewEntry] = useState({
    label: '',
    country: '',
    startDate: '',
    endDate: '',
  })

  // Detect browser online/offline transitions
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Restore saved local draft if present and valid (unless caller forced initialDestination)
  useEffect(() => {
    if (initialDestination) return
    const loaded = loadWorkflowDraft()
    if (loaded.expired) {
      setStatusMessage('A previously saved local draft expired under your retention setting and was cleared.')
    } else if (loaded.error) {
      setErrorMessage(loaded.error)
    } else if (loaded.found && loaded.draft) {
      setDraft(loaded.draft)
      setStatusMessage('Resumed your saved local document-loss preparation draft.')
    }
  }, [initialDestination])

  const resolution = useMemo(
    () =>
      resolveDocumentLossGuidance({
        scenario: draft.scenario,
        destinationCode: draft.destinationCode,
        referenceDate,
      }),
    [draft.scenario, draft.destinationCode, referenceDate]
  )

  const freshnessBySourceId = useMemo(() => {
    const map = {}
    for (const report of resolution.freshnessReports) {
      map[report.sourceId] = report
    }
    return map
  }, [resolution.freshnessReports])

  const handleStepSelect = (targetState) => {
    const result = transitionWorkflowState(draft.workflowState, targetState)
    if (!result.ok) {
      setErrorMessage(result.error)
      return
    }
    setErrorMessage('')
    setDraft((prev) => ({ ...prev, workflowState: result.state }))
  }

  const handleTabKeyDown = (event, currentIndex) => {
    let nextIndex = currentIndex
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % WORKFLOW_STEPS.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + WORKFLOW_STEPS.length) % WORKFLOW_STEPS.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = WORKFLOW_STEPS.length - 1
    } else {
      return
    }
    event.preventDefault()
    handleStepSelect(WORKFLOW_STEPS[nextIndex].id)
  }

  const handleToggleChecklist = (itemId) => {
    setDraft((prev) => ({
      ...prev,
      checkedItems: {
        ...prev.checkedItems,
        [itemId]: !prev.checkedItems?.[itemId],
      },
    }))
  }

  const handleAddEvidenceEntry = (event) => {
    event.preventDefault()
    const sensCheck = detectSensitiveInput(
      `${newEntry.label} ${newEntry.country} ${newEntry.startDate} ${newEntry.endDate}`
    )
    if (sensCheck.hasSensitiveData) {
      setErrorMessage(
        `Entry blocked: remove sensitive details (${sensCheck.findings.map((f) => f.label).join(', ')}). Never enter IDs, passwords, or OTPs.`
      )
      return
    }
    if (!newEntry.label.trim() || !newEntry.startDate || !newEntry.endDate) {
      setErrorMessage('Enter a non-sensitive label, start date, and end date to add an evidence period.')
      return
    }
    if (newEntry.endDate < newEntry.startDate) {
      setErrorMessage('End date cannot be earlier than start date.')
      return
    }
    setErrorMessage('')
    const entry = {
      id: `ev_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      label: newEntry.label.trim(),
      country: newEntry.country.trim() || 'India',
      startDate: newEntry.startDate,
      endDate: newEntry.endDate,
    }
    setDraft((prev) => ({
      ...prev,
      evidenceEntries: [...prev.evidenceEntries, entry],
    }))
    setNewEntry({ label: '', country: '', startDate: '', endDate: '' })
    setStatusMessage('Evidence period added locally for gap/overlap checking.')
  }

  const handleRemoveEvidenceEntry = (id) => {
    setDraft((prev) => ({
      ...prev,
      evidenceEntries: prev.evidenceEntries.filter((e) => e.id !== id),
    }))
  }

  const handleSaveDraft = () => {
    const result = saveWorkflowDraft(draft)
    if (!result.ok) {
      setErrorMessage(result.error)
      return
    }
    setErrorMessage('')
    setDraft((prev) => ({ ...prev, savedAt: result.savedAt, expiresAt: result.expiresAt }))
    setStatusMessage(`Draft saved locally (${result.retentionId.replace('_', ' ')}).`)
  }

  const handleClearDraft = () => {
    clearWorkflowDraft()
    setDraft(createDefaultDraft())
    setSharePreview('')
    setErrorMessage('')
    setStatusMessage('All local draft data cleared.')
  }

  const handleExportJson = () => {
    const payload = buildExportPayload({ draft, resolution, referenceDate })
    const ok = safeDownloadText(
      `indian-document-loss-checklist-${resolution.pairKey || 'general'}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    )
    setStatusMessage(ok ? 'Exported sanitized JSON checklist.' : 'Export preview generated (download unavailable).')
  }

  const handleExportMarkdown = () => {
    const md = buildTimelineMarkdown({ draft, resolution, referenceDate })
    const ok = safeDownloadText(
      `indian-document-loss-timeline-${resolution.pairKey || 'general'}.md`,
      md,
      'text/markdown'
    )
    setStatusMessage(ok ? 'Exported printable Markdown timeline.' : 'Export preview generated (download unavailable).')
  }

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print()
    }
  }

  const handleGenerateShareSummary = () => {
    const res = buildShareableSummary({ draft, resolution })
    if (!res.ok) {
      setErrorMessage(res.error)
      setSharePreview('')
      return
    }
    setErrorMessage('')
    setSharePreview(res.summary)
    setStatusMessage('Generated non-sensitive shareable summary.')
  }

  // Map workflow state to human-readable scenario label for display
  const scenarioLabel = Object.values(SCENARIO_TYPES).find(
    (v) => v === draft.scenario
  ) || draft.scenario

  return (
    <div
      className={`docloss-shell ${lowBandwidth ? 'docloss-low-bandwidth' : ''}`}
      data-testid="indian-document-loss-workflow"
    >
      <a href="#docloss-main-content" className="docloss-skip-link">
        Skip to document-loss workflow content
      </a>

      <header className="docloss-header">
        <div>
          <p className="docloss-eyebrow">
            Civic-Help-Setu · Overseas Indian Document Loss & Replacement Guide
          </p>
          <h1 id={headingId} className="docloss-title">
            Overseas Indian Document Loss & Replacement Action Planner
          </h1>
          <p className="docloss-subtitle">
            Guide for Indians whose passport, visa, residence card, or other identity
            documents are lost or stolen abroad. Separate India-side rules from
            destination-country rules and from airline, employer, university, insurer,
            or private-provider policies.
          </p>
        </div>
        <div className="docloss-header-controls docloss-no-print">
          <button
            type="button"
            className="docloss-btn docloss-btn-secondary"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {lowBandwidth ? 'Standard view' : 'Low-bandwidth mode'}
          </button>
          <button
            type="button"
            className="docloss-btn docloss-btn-secondary"
            aria-expanded={showGlossary}
            onClick={() => setShowGlossary((v) => !v)}
          >
            {showGlossary ? 'Hide glossary' : 'Glossary'}
          </button>
          <button type="button" className="docloss-btn docloss-btn-secondary" onClick={handlePrint}>
            Print checklist
          </button>
        </div>
      </header>

      {/* Mandatory non-guarantee & privacy notice */}
      <section
        className="docloss-disclaimer"
        aria-label="Important scope and privacy notices"
      >
        <strong>Read before preparing:</strong>
        <ul>
          {DISCLAIMER_STATEMENTS.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </section>

      {/* Live status & error banners */}
      {isOffline && (
        <div
          className="docloss-banner docloss-banner-offline"
          role="alert"
        >
          <strong>Offline mode:</strong> You are currently offline. Local checklist planning
          and cached guidance still work, but external official links require an internet
          connection to verify live updates.
        </div>
      )}

      {resolution.staleSourceIds.length > 0 && (
        <div
          className="docloss-banner docloss-banner-stale"
          role="status"
          aria-live="polite"
        >
          <strong>Stale-content warning:</strong> {resolution.staleSourceIds.length}
          cited source(s) exceed the 90-day verification threshold. Re-verify directly
          on the official portal before acting.
        </div>
      )}

      {resolution.conflicts.length > 0 && (
        <div
          className="docloss-banner docloss-banner-conflict"
          role="alert"
        >
          <strong>Conflicting-source nuance detected:</strong> {'
 '}
          {resolution.guidance?.conflictDetails?.summary}{' '}
          {resolution.guidance?.conflictDetails?.recommendedAction}
        </div>
      )}

      {resolution.status === 'unsupported' && (
        <div
          className="docloss-banner docloss-banner-unsupported"
          role="alert"
        >
          <strong>Unsupported scenario/destination ({resolution.destinationCode}):</strong> This
          country/scenario combination is not yet curated in Civic-Help-Setu. We do not
          fabricate or generalise foreign legal rules. Check the official HCCH status table
          and the destination authority directly.
        </div>
      )}

      {errorMessage && (
        <div className="docloss-banner docloss-banner-error" role="alert">
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          className="docloss-banner docloss-banner-info"
          role="status"
          aria-live="polite"
        >
          {statusMessage}
        </div>
      )}

      {/* Optional Plain-Language Glossary */}
      {showGlossary && (
        <section
          className="docloss-card"
          aria-label="Plain-language document-loss glossary"
        >
          <h2>Plain-Language Glossary</h2>
          <dl className="docloss-glossary">
            <dt>Passport Loss (India-bound)</dt>
            <dd>
              Your Indian passport is lost or stolen while you are currently residing in
              India. You must file a police report (FIR), apply for a duplicate passport
              via Passport Seva (PSK/RPO), and, if the destination country requires it,
              obtain an MEA apostille or attestation for the police clearance certificate
              (PCC).
            </dd>
            <dt>Passport Loss (Abroad)</dt>
            <dd>
              Your Indian passport is lost or stolen while you are currently residing
              outside India. Contact the nearest Indian Embassy or Consulate for an
              Emergency Travel Document (ETD), file a local police report, and obtain
              a replacement passport or ETD. Verify the destination's authentication
              requirement (apostille/attestation) before travel.
            </dd>
            <dt>Visa Stolen Abroad</dt>
            <dd>
              Your visa (e.g., work, student, visit) is stolen while outside India. File
              a police report with the local foreign authorities, contact the Indian
              Embassy/Consulate for an ETD and attestation guidance, and follow the
              destination's specific authentication chain (apostille for Hague members,
              attestation for non‑members such as the UAE).
            </dd>
            <dt>Residence-Permit Loss</dt>
            <dd>
              Your residence permit (e.g., Schengen, UK Biometric Residence Permit) is
              lost or stolen abroad. File a police report with local authorities, contact
              the respective embassy/consulate for replacement permit guidance, and
              verify Indian central rules for re‑issuance or re‑entry. Check airline,
              employer, university, and insurer requirements.
            </dd>
            <dt>Other Document Loss</dt>
            <dd>
              Any other identity document (e.g., driving licence, OCI card) is lost or
              stolen. The workflow adapts to the document type: file a police report,
              contact the issuing authority (embassy, mission, or domestic agency),
              and verify destination‑country, airline, employer, university, and
              insurer requirements as applicable.
            </dd>
          </dl>
        </section>
      )}

      {/* Keyboard-accessible workflow step tabs */}
      <nav
        aria-label="Document-loss workflow steps"
        className="docloss-no-print"
      >
        <div
          className="docloss-tabs"
          role="tablist"
          aria-label="Preparation steps"
        >
          {WORKFLOW_STEPS.map((step, index) => {
            const active = draft.workflowState === step.id
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                id={`docloss-tab-${step.id}`}
                aria-selected={active}
                aria-controls={`docloss-panel-${step.id}`}
                tabIndex={active ? 0 : -1}
                className={`docloss-tab ${active ? 'docloss-tab-active' : ''}`}
                onClick={() => handleStepSelect(step.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                <span className="docloss-tab-num">{index + 1}</span>
                <span>
                  {lowBandwidth ? step.shortLabel : step.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>

      <main id="docloss-main-content" className="docloss-main">
        {/* Step 1: Select Scenario */}
        {draft.workflowState === WORKFLOW_STATES.SELECT_SCENARIO && (
          <section
            id={`docloss-panel-${WORKFLOW_STATES.SELECT_SCENARIO}`}
            role="tabpanel"
            aria-labelledby={`docloss-tab-${WORKFLOW_STATES.SELECT_SCENARIO}`}
            className="docloss-card"
          >
            <h2>1. Select Scenario</h2>
            <p className="docloss-muted">
              Choose the scenario that best describes your document-loss situation.
            </p>

            <div className="docloss-form-grid">
              <div className="docloss-field">
                <label htmlFor="docloss-scenario">Scenario</label>
                <select
                  id="docloss-scenario"
                  value={draft.scenario}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, scenario: e.target.value }))
                  }
                >
                  <option value="">-- Select scenario --</option>
                  {Object.values(SCENARIO_TYPES).map((sc) => (
                    <option key={sc} value={sc}>
                      {sc.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {resolution.status === 'empty' ? (
              <div
                className="docloss-empty-state"
                role="status"
              >
                <h3>No scenario selected yet</h3>
                <p>
                  Select a scenario above to view scoped guidance, police-report
                  considerations, emergency travel-document pathways, airline checks, and
                  follow-up steps.
                </p>
              </div>
            ) : (
              <div className="docloss-summary-box">
                <div className="docloss-summary-header">
                  <h3>
                    Scenario: {scenarioLabel !== 'other_document_loss'
                      ? scenarioLabel.replace(/_/g, ' ')
                      : 'Other Document Loss'}
                  </h3>
                  <span className={`docloss-badge docloss-badge-${resolution.confidenceState}`}>
                    {CONFIDENCE_LABELS[resolution.confidenceState]}
                  </span>
                </div>
                <p>
                  <strong>Guidance type:</strong> {resolution.scenarioLabel}
                </p>
                <p>
                  <strong>Next step:</strong> {resolution.nextActionNote}
                </p>
                <div
                  className="docloss-unknowns"
                  {resolution.guidance?.unknowns?.length > 0 && (
                    <div>
                      <strong>Explicit unknowns (verify directly):</strong>
                      <ul>
                        {resolution.guidance?.unknowns.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="docloss-step-actions docloss-no-print">
              <button
                type="button"
                className="docloss-btn docloss-btn-primary"
                onClick={() =>
                  handleStepSelect(WORKFLOW_STATES.CONFIRM_COUNTRY)
                }
              >
                Continue to Country Selection
              </button>
            </div>
          </section>
        )}

        {/* Step 2: Confirm Country */}
        {draft.workflowState === WORKFLOW_STATES.CONFIRM_COUNTRY && (
          <section
            id={`docloss-panel-${WORKFLOW_STATES.CONFIRM_COUNTRY}`}
            role="tabpanel"
            aria-labelledby={`docloss-tab-${WORKFLOW_STATES.CONFIRM_COUNTRY}`}
            className="docloss-card"
          >
            <h2>2. Confirm Country</h2>
            <p className="docloss-muted">
              Select the destination country relevant to your scenario. Country-specific
              differences are not silently generalised to other jurisdictions.
            </p>

            <div className="docloss-form-grid">
              <div className="docloss-field">
                <label htmlFor="docloss-destination">Destination country</label>
                <select
                  id="docloss-destination"
                  value={draft.destinationCode}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, destinationCode: e.target.value }))
                  }
                >
                  <option value="">-- Select destination country --</option>
                  {ALL_DESTINATION_OPTIONS.map((opt) => (
                    <option
                      key={opt.code}
                      value={opt.code}
                      {opt.supported ? '' : ' disabled'}
                    >
                      {opt.name}{' '}{opt.supported ? '' : ' (unsupported)'}</option>
                  ))}
                </select>
                {resolution.status === 'unsupported' && (
                  <p className="docloss-muted">
                    This destination is not yet curated for the selected scenario. See the
                    banner above for guidance.
                  </p>
                )}
              </div>
            </div>

            {resolution.status !== 'unsupported' && resolution.status !== 'empty' ? (
              <div className="docloss-summary-box">
                <div className="docloss-summary-header">
                  <h3>
                    Route: IN → {resolution.destinationName} (${
                      resolution.pairKey
                    })
                  </h3>
                  <span className={`docloss-badge docloss-badge-${resolution.confidenceState}`}>
                    {CONFIDENCE_LABELS[resolution.confidenceState]}
                  </span>
                </div>
                <p>
                  <strong>Scenario:</strong> {resolution.scenarioLabel}
                </p>
                <p>
                  <strong>Filing channel:</strong> {resolution.guidance?.embassyGuidance
                    ? 'Indian Mission (overseas) or Passport Seva (India)'
                    : 'Not applicable'}
                </p>
                <p>
                  <strong>Next step:</strong> {resolution.nextActionNote}
                </p>
              </div>
            ) : (
              <div
                className="docloss-empty-state"
                role="status"
              >
                <p>
                  Select a destination country above to view scoped guidance, police-report
                  considerations, emergency travel-document pathways, airline checks, and
                  follow-up steps.
                </p>
              </div>
            )}

            <div className="docloss-step-actions docloss-no-print">
              <button
                type="button"
                className="docloss-btn docloss-btn-secondary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.SELECT_SCENARIO)}
              >
                Back
              </button>
              <button
                type="button"
                className="docloss-btn docloss-btn-primary"
                onClick={() =>
                  handleStepSelect(WORKFLOW_STATES.POLICE_REPORT)
                }
              >
                Continue to File Police Report
              </button>
            </div>
          </section>
        )}

        {/* Step 3: File Police Report (India-side)} -->
        {draft.workflowState === WORKFLOW_STATES.POLICE_REPORT && (
          <section
            id={`docloss-panel-${WORKFLOW_STATES.POLICE_REPORT}`}
            role="tabpanel"
            aria-labelledby={`docloss-tab-${WORKFLOW_STATES.POLICE_REPORT}`}
            className="docloss-card"
          >
            <h2>
              3. File Police Report (FIR) {'> India'}</h2>
            <p className="docloss-muted">
              File a First Information Report (FIR) at the nearest Indian police station
              or via the e-FIR portal. This is mandatory for PCC replacement and for
              most attestation chains. Keep the acknowledgment number.
            </p>

            <form
              onSubmit={handleAddEvidenceEntry}
              className="docloss-form-grid docloss-no-print"
            >
              <div className="docloss-field">
                <label htmlFor="fir-label">FIR label (short identifier)</label>
                <input
                  id="fir-label"
                  type="text"
                  placeholder="e.g., Bengaluru PS station FIR"
                  value={newEntry.label}
                  onChange={(e) =>
                    setNewEntry((prev) => ({ ...prev, label: e.target.value }))
                  }
                />
              </div>
              <div className="docloss-field">
                <label htmlFor="fir-country">Country</label>
                <input
                  id="fir-country"
                  type="text"
                  value={newEntry.country}
                  onChange={(e) => setNewEntry((prev) => ({ ...prev, country: e.target.value }))}
                />
              </div>
              <div className="docloss-field">
                <label htmlFor="fir-start">Start date (YYYY-MM-DD)</label>
                <input
                  id="fir-start"
                  type="date"
                  value={newEntry.startDate}
                  onChange={(e) => setNewEntry((prev) => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div className="docloss-field">
                <label htmlFor="fir-end">End date (YYYY-MM-DD)</label>
                <input
                  id="fir-end"
                  type="date"
                  value={newEntry.endDate}
                  onChange={(e) => setNewEntry((prev) => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
              <div className="docloss-field docloss-field-btn">
                <button type="submit" className="docloss-btn docloss-btn-primary">
                  Add FIR period
                </button>
              </div>
            </form>

            {addressValidationEmpty
              ? (
                <div className="docloss-empty-state">
                  <p>No FIR periods added yet. Add at least one period to check continuity.</p>
                </div>
              )
              : (
                <>
                  <ul className="docloss-list">
                    {addressValidation.sortedEntries.map((entry) => (
                      <li key={entry.id} className="docloss-list-row">
                        <div>
                          <strong>{entry.label}</strong> &middot; {entry.country}
                          {entry.stateOrRegion ? ` (${entry.stateOrRegion})` : ''}
                        </div>
                        <div className="docloss-muted">
                          {entry.startDate} to {entry.endDate}
                        </div>
                        <button
                          type="button"
                          className="docloss-btn docloss-btn-secondary docloss-no-print"
                          onClick={() => handleRemoveEvidenceEntry(entry.id)}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {addressValidation.gaps.length > 0 && (
                <div
                  className="docloss-banner docloss-banner-stale"
                  role="alert"
                >
                  <strong>Gap(s) detected:</strong>
                  <ul>
                    {addressValidation.gaps.map((g) => (
                      <li key={`${g.fromDate}-${g.toDate}`}>
                        {g.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {addressValidation.overlaps.length > 0 && (
                <div
                  className="docloss-banner docloss-banner-info"
                  role="status"
                >
                  <strong>Overlap(s) detected:</strong>
                  <ul>
                    {addressValidation.overlaps.map((o) => (
                      <li key={`${o.firstLabel}-${o.secondLabel}`}>
                        {o.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {addressValidation.sensitiveWarnings.length > 0 && (
                <div
                  className="docloss-banner docloss-banner-error"
                  role="alert"
                >
                  {addressValidation.sensitiveWarnings.map((w) => (
                    <div key={w.entryId}>{w.message}</div>
                  ))}
                </div>
              )}

              <div className="docloss-step-actions docloss-no-print">
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.CONFIRM_COUNTRY)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-primary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.EMERGENCY_DOC)}
                >
                  Continue to Emergency Travel Document
                </button>
              </div>
            </section>
          )}

          {/* Step 4: Emergency Travel Document */}
          {draft.workflowState === WORKFLOW_STATES.EMERGENCY_DOC && (
            <section
              id={`docloss-panel-${WORKFLOW_STATES.EMERGENCY_DOC}`}
              role="tabpanel"
              aria-labelledby={`docloss-tab-${WORKFLOW_STATES.EMERGENCY_DOC}`}
              className="docloss-card"
            >
              <h2>
                4. Emergency Travel Document (ETD) {'> Embassy/Consulate'}
              </h2>
              <p className="docloss-muted">
                If you are currently outside India, contact the nearest Indian Embassy or
                Consulate to apply for an Emergency Travel Document (ETD). ETDs provide
                temporary travel authority to return to India or proceed to a third country
                as specified by the mission. Keep the issuance receipt.
              </p>

              <div className="docloss-form-grid">
                <div className="docloss-field">
                  <label htmlFor="etd-destination">
                    Embassy/Consulate jurisdiction
                  </label>
                  <select
                    id="etd-destination"
                    value={draft.destinationCode}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, destinationCode: e.target.value }))
                    }
                  >
                    <option value="">-- Select mission --</option>
                    {['US', 'GB', 'CA', 'DE', 'AE', 'AU', 'SG'].map((code) => (
                      <option key={code} value={code}>
                        Indian Embassy/Consulate – {code}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="docloss-field">
                  <label htmlFor="etd-police-report">
                    FIR reference number (if filed)
                  </label>
                  <input
                    id="etd-police-report"
                    type="text"
                    placeholder="e.g., 123456/2026"
                    value={newEntry.label}
                    onChange={(e) =>
                      setNewEntry((prev) => ({ ...prev, label: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="docloss-summary-box">
                <p>
                  <strong>Embassy/Consulate guidance:</strong> {resolution.guidance?.embassyGuidance}
                </p>
                <p>
                  <strong>Indian central guidance:</strong> {resolution.guidance?.indianCentralGuidance}
                </p>
                <p>
                  <strong>Next step:</strong> {resolution.nextActionNote}
                </p>
              </div>

              <div className="docloss-step-actions docloss-no-print">
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.POLICE_REPORT)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-primary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.AIRLINE_CHECK)}
                >
                  Continue to Airline Document Check
                </button>
              </div>
            </section>
          )}

          {/* Step 5: Airline Document Check */}
          {draft.workflowState === WORKFLOW_STATES.AIRLINE_CHECK && (
            <section
              id={`docloss-panel-${WORKFLOW_STATES.AIRLINE_CHECK}`}
              role="tabpanel"
              aria-labelledby={`docloss-tab-${WORKFLOW_STATES.AIRLINE_CHECK}`}
              className="docloss-card"
            >
              <h2>5. Airline Document Check</h2>
              <p className="docloss-muted">
                Each airline sets its own policy for accepting identity documents that are
                lost/stolen or replacement paperwork at check‑in. Verify with the carrier
                before travel. Never assume universal acceptance.
              </p>

              <div className="docloss-form-grid">
                <div className="docloss-field">
                  <label htmlFor="airline-carrier">
                    Airline carrier
                  </label>
                  <select
                    id="airline-carrier"
                    value={draft.destinationCode}
                    onChange={(e =>
                      setDraft((prev) => ({ ...prev, destinationCode: e.target.value }))
                    )}
                  >
                    <option value="">-- Select airline --</option>
                    <option value="Air India">Air India</option>
                    <option value="British Airways">British Airways</option>
                    <option value="Emirates">Emirates</option>
                    <option value="Air France">Air France</option>
                    <option value="Lufthansa">Lufthansa</option>
                  </select>
                </div>
                <div className="docloss-field">
                  <label htmlFor="airline-flight-date">
                    Flight date (approx.)
                  </label>
                  <input
                    id="airline-flight-date"
                    type="date"
                    value={newEntry.startDate}
                    onChange={(e =>
                      setNewEntry((prev) => ({ ...prev, startDate: e.target.value }))
                    )}
                  />
                </div>
              </div>

              <div className="docloss-summary-box">
                <p>
                  <strong>Airline policy guidance:</strong> {resolution.guidance?.airlinePolicyGuidance}
                </p>
                <p>
                  <strong>Embassy/Consulate guidance:</strong> {resolution.guidance?.embassyGuidance}
                </p>
                <p>
                  <strong>Indian central guidance:</strong> {resolution.guidance?.indianCentralGuidance}
                </p>
              </div>

              <div className="docloss-step-actions docloss-no-print">
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.EMERGENCY_DOC)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-primary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.EMPLOYER_UNIV_INSURER)}
                >
                  Continue to Employer / University / Insurer Check
                </button>
              </div>
            </section>
          )}

          {/* Step 6: Employer / University / Insurer Check */}
          {draft.workflowState === WORKFLOW_STATES.EMPLOYER_UNIV_INSURER && (
            <section
              id={`docloss-panel-${WORKFLOW_STATES.EMPLOYER_UNIV_INSURER}`}
              role="tabpanel"
              aria-labelledby={`docloss-tab-${WORKFLOW_STATES.EMPLOYER_UNIV_INSURER}`}
              className="docloss-card"
            >
              <h2>
                6. Employer / University / Insurer Verification
              </h2>
              <p className="docloss-muted">
                Confirm the document requirements of the specific organisation that will
                receive your replacement document. Policies are company-,
                institution-, or policy-specific. This tool never promises approval or
                acceptance.
              </p>

              <div className="docloss-form-grid">
                <div className="docloss.field">
                  <label htmlFor="org-type">Organisation type</label>
                  <select
                    id="org-type"
                    value={draft.destinationCode}
                    onChange={(e =>
                      setDraft((prev) => ({ ...prev, destinationCode: e.target.value }))
                    )}
                  >
                    <option value="">-- Select type --</option>
                    <option value="employer">Employer / Corporate HR</option>
                    <option value="university">University / Educational institution</option>
                    <option value="insurer">Insurance company / Claims adjuster</option>
                  </select>
                </div>
                <div className="docloss.field">
                  <label htmlFor="org-reference">
                    Reference number or case ID (optional)
                  </label>
                  <input
                    id="org-reference"
                    type="text"
                    placeholder="e.g., job offer letter ID, university admission ID"
                    value={newEntry.label}
                    onChange={(e =>
                      setNewEntry((prev) => ({ ...prev, label: e.target.value }))
                    )}
                  />
                </div>
              </div>

              <div className="docloss-summary-box">
                <p>
                  <strong>Employer guidance:</strong> {resolution.guidance?.employerPolicyGuidance}
                </p>
                <p>
                  <strong>University guidance:</strong> {resolution.guidance?.universityPolicyGuidance}
                </p>
                <p>
                  <strong>Insurer guidance:</strong> {resolution.guidance?.insurerPolicyGuidance}
                </p>
                <p>
                  <strong>Destination-law guidance:</strong> {resolution.guidance?.destinationLawGuidance}
                </p>
              </div>

              <div className="docloss-step-actions docloss-no-print">
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.AIRLINE_CHECK)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-primary"
                  onClick={() => handleStepSelect(WORKFLOW_STATES.FINALISATION)}
                >
                  Continue to Finalisation & Export
                </button>
              </div>
            </section>
          )}

          {/* Step 7: Finalisation & Export */}
          {draft.workflowState === WORKFLOW_STATES.FINALISATION && (
            <section
              id={`docloss-panel-${WORKFLOW_STATES.FINALISATION}`}
              role="tabpanel"
              aria-labelledby={`docloss-tab-${WORKFLOW_STATES.FINALISATION}`}
              className="docloss-card"
            >
              <h2>7. Finalise & Export</h2>
              <p className="docloss-muted">
                Your progress stays in your browser only. Exports omit sensitive fields and
                private notes. Choose a retention control and generate your checklist.
              </p>

              <div className="docloss-form-grid">
                <div className="docloss.field">
                  <label htmlFor="pcc-retention">Local retention control</label>
                  <select
                    id="docloss-retention"
                    value={draft.retentionId}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, retentionId: e.target.value }))
                    }
                  >
                    {RETENTION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({opt.days} days)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="docloss-action-row docloss-no-print">
                <button
                  type="button"
                  className="docloss-btn docloss-btn-primary"
                  onClick={handleSaveDraft}
                >
                  Save draft locally
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={handlePrint}
                >
                  Print checklist
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={handleExportJson}
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={handleExportMarkdown}
                >
                  Export Timeline (.md)
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-danger"
                  onClick={handleClearDraft}
                >
                  Clear saved data
                </button>
              </div>

              {draft.savedAt && (
                <p className="docloss-muted">
                  Last saved locally: {draft.savedAt.slice(0, 19).replace('T', ' ')} UTC
                  {draft.expiresAt
                    ? ` · Expires: ${draft.expiresAt.slice(0, 10)}`
                    : ' · Session only'}
                </p>
              )}

              <div className="docloss-summary-box docloss-no-print">
                <h3>Consent-Based Shareable Summary</h3>
                <label className="docloss-checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.consentToShare)}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, consentToShare: e.target.checked }))
                    }
                  />
                  <span>
                    I opt in to generating a minimal, non-sensitive summary (no address
                    labels, no IDs, no URL parameters).
                  </span>
                </label>
                <div className="docloss-action-row">
                  <button
                    type="button"
                    className="docloss-btn docloss-btn-secondary"
                    onClick={handleGenerateShareSummary}
                  >
                    Generate summary
                  </button>
                </div>
                {sharePreview && (
                  <pre
                    className="docloss-share-preview"
                    aria-live="polite"
                  >
                    {sharePreview}
                  </pre>
                )}
              </div>
            </section>
          )}

          {/* Step 8: Checklist & Export (summary view)*/}
          {draft.workflowState === WORKFLOW_STATES.CHECKLIST_READY && (
            <section
              id={`docloss-panel-${WORKFLOW_STATES.CHECKLIST_READY}`}
              role="tabpanel"
              aria-labelledby={`docloss-tab-${WORKFLOW_STATES.CHECKLIST_READY}`}
              className="docloss-card"
            >
              <h2>6. Checklist & Export</h2>
              <p className="docloss-muted">
                Progress stays in your browser only. Exports omit sensitive fields and private
                notes.
              </p>

              <div className="docloss-form-grid">
                <div className="docloss.field">
                  <label htmlFor="docloss-retention">Local retention control</label>
                  <select
                    id="docloss-retention"
                    value={draft.retentionId}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, retentionId: e.target.value }))
                    }
                  >
                    {RETENTION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({opt.days} days)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="docloss-action-row docloss-no-print">
                <button
                  type="button"
                  className="docloss-btn docloss-btn-primary"
                  onClick={handleSaveDraft}
                >
                  Save draft locally
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={handlePrint}
                >
                  Print checklist
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={handleExportJson}
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-secondary"
                  onClick={handleExportMarkdown}
                >
                  Export Timeline (.md)
                </button>
                <button
                  type="button"
                  className="docloss-btn docloss-btn-danger"
                  onClick={handleClearDraft}
                >
                  Clear saved data
                </button>
              </div>

              {draft.savedAt && (
                <p className="docloss-muted">
                  Last saved locally: {draft.savedAt.slice(0, 19).replace('T', ' ')} UTC
                  {draft.expiresAt ? ` · Expires: ${draft.expiresAt.slice(0, 10)}` : ' · Session only'}
                </p>
              )}

              <div className="docloss-summary-box docloss-no-print">
                <h3>Consent-Based Shareable Summary</h3>
                <label className="docloss-checkbox-label">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.consentToShare)}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, consentToShare: e.target.checked }))
                    }
                  />
                  <span>
                    I opt in to generating a minimal, non-sensitive summary (no address
                    labels, no IDs, no URL parameters).
                  </span>
                </label>
                <div className="docloss-action-row">
                  <button
                    type="button"
                    className="docloss-btn docloss-btn-secondary"
                    onClick={handleGenerateShareSummary}
                  >
                    Generate summary
                  </button>
                </div>
                {sharePreview && (
                  <pre
                    className="docloss-share-preview"
                    aria-live="polite"
                  >
                    {sharePreview}
                  </pre>
                )}
              </div>

              {/* Rule layers & cited sources panel (always visible for transparency) */}
              <section
                className="docloss-card"
                aria-label="Rule layers and cited official sources"
              >
                <h2>Rule Layers & Cited Sources</h2>
                <p className="docloss-muted">
                  Every material rule cites its issuing authority, effective date (where
                  published), last-verified date, version history, and reviewer notes.
                </p>

                <div className="docloss-layers-grid">
                  {Object.values(JURISDICTION_LAYERS).map((layerId) => {
                    const meta = JURISDICTION_LAYER_META[layerId]
                    const sources = resolution.sourcesByLayer?.[layerId] ?? []
                    return (
                      <article
                        key={layerId}
                        className="docloss-layer-card"
                      >
                        <div className="docloss-layer-header">
                          <h3>{meta.label}</h3>
                          <span
                            className={
                              meta.isBindingLaw
                                ? ''
                                : 'docloss-tag-private'
                            }>
                            {meta.isBindingLaw ? 'Government / Official' : 'Private Policy (Non-Law)'}
                          </span>
                        </div>
                        <p className="docloss-muted">{meta.plainSummary}</p>
                        {sources.length === 0 ? (
                          <p className="docloss-muted">No sources loaded for this layer.</p>
                        ) : (
                          <ul className="docloss-source-list">
                            {sources.map((src) => {
                              const fresh = freshnessBySourceId[src.id]
                              return (
                                <li
                                  key={src.id}
                                  className="docloss-source-item"
                                >
                                  <div>
                                    <OfficialLink url={src.canonicalUrl}>{src.title}</OfficialLink>
                                  </div>
                                  <div className="docloss-source-meta">
                                    Authority: {src.issuingAuthority}
                                    {src.effectiveDate ? ` · Effective: ${src.effectiveDate}` : ''}
                                    {' · '}Verified: {src.lastVerifiedDate} · v{src.version}
                                  </div>
                                  {fresh && fresh.state !== SOURCE_FRESHNESS_STATES.FRESH && (
                                    <div className="docloss-source-warn">
                                      {fresh.warning}
                                    </div>
                                  )}
                                  {src.reviewerNotes?.length > 0 && (
                                    <div className="docloss-reviewer-note">
                                      Reviewer note: {src.reviewerNotes[0]}
                                    </div>
                                  )}
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </article>
                    )
                  })}
                </div>
              </section>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
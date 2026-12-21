/**
 * Indian Police Clearance Certificate (PCC) for Overseas Use Workflow (#3947)
 *
 * Accessible, responsive, low-bandwidth-ready React workflow covering:
 * 1. Scope & Country-Pair Routing (with unsupported, empty, stale & conflicting-source states)
 * 2. Address History Preparation (gap/overlap checks + local sensitive-data blocking)
 * 3. Appointment Readiness Checklist (layer-separated items)
 * 4. Status Interpretation Guide (plain-language, explicit unknown fallback)
 * 5. Destination-Country Authentication Pathway (Apostille vs Attestation vs Verify)
 * 6. Checklist & Export (save/resume, retention TTL, print view, JSON/MD export, consent-gated share)
 *
 * Security & privacy invariants:
 * - Never requests passwords, OTPs, Aadhaar/PAN/passport numbers, or document scans
 * - Validates locally and blocks persisting detected sensitive values
 * - Never leaks user details into URL query strings, analytics, or console logs
 * - All external links are validated https:// official destinations opened in a new tab with rel="noopener noreferrer"
 * - No unsafe HTML injection APIs (passes eslint.security.config.js)
 */

import { useEffect, useId, useMemo, useState } from 'react'
import {
  ALL_DESTINATION_OPTIONS,
  APPLICANT_LOCATIONS,
  APPOINTMENT_READINESS_ITEMS,
  DISCLAIMER_STATEMENTS,
  JURISDICTION_LAYERS,
  JURISDICTION_LAYER_META,
  PCC_GLOSSARY,
  PCC_PURPOSES,
  PCC_SOURCE_MAP,
  RETENTION_OPTIONS,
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
  interpretPccStatus,
  isSafeHttpsUrl,
  loadWorkflowDraft,
  resolvePccGuidance,
  saveWorkflowDraft,
  transitionWorkflowState,
  validateAddressHistory,
} from './indianPccOverseasWorkflowService.js'
import './IndianPccOverseasWorkflow.css'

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

export default function IndianPccOverseasWorkflow({
  initialDestination = '',
  referenceDate = undefined,
}) {
  const headingId = useId()
  const [draft, setDraft] = useState(() => {
    const base = createDefaultDraft()
    return initialDestination ? { ...base, destinationCode: initialDestination } : base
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
    country: 'India',
    stateOrRegion: '',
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
      setStatusMessage('Resumed your saved local PCC preparation draft.')
    }
  }, [initialDestination])

  const resolution = useMemo(
    () =>
      resolvePccGuidance({
        destinationCode: draft.destinationCode,
        purpose: draft.purpose,
        applicantLocation: draft.applicantLocation,
        referenceDate,
      }),
    [draft.destinationCode, draft.purpose, draft.applicantLocation, referenceDate]
  )

  const addressValidation = useMemo(
    () => validateAddressHistory(draft.addressEntries),
    [draft.addressEntries]
  )

  const selectedStatus = useMemo(
    () => interpretPccStatus(draft.selectedStatusId),
    [draft.selectedStatusId]
  )

  const completedChecklistCount = useMemo(
    () => APPOINTMENT_READINESS_ITEMS.filter((item) => draft.checkedItems?.[item.id]).length,
    [draft.checkedItems]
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

  const handleAddAddressEntry = (event) => {
    event.preventDefault()
    const sensCheck = detectSensitiveInput(`${newEntry.label} ${newEntry.country} ${newEntry.stateOrRegion}`)
    if (sensCheck.hasSensitiveData) {
      setErrorMessage(
        `Entry blocked: remove sensitive details (${sensCheck.findings.map((f) => f.label).join(', ')}). Never enter IDs, passwords, or OTPs.`
      )
      return
    }
    if (!newEntry.label.trim() || !newEntry.startDate || !newEntry.endDate) {
      setErrorMessage('Enter a non-sensitive label, start date, and end date to add an address period.')
      return
    }
    if (newEntry.endDate < newEntry.startDate) {
      setErrorMessage('End date cannot be earlier than start date.')
      return
    }
    setErrorMessage('')
    const entry = {
      id: `addr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      label: newEntry.label.trim(),
      country: newEntry.country.trim() || 'India',
      stateOrRegion: newEntry.stateOrRegion.trim(),
      startDate: newEntry.startDate,
      endDate: newEntry.endDate,
    }
    setDraft((prev) => ({
      ...prev,
      addressEntries: [...prev.addressEntries, entry],
    }))
    setNewEntry({ label: '', country: 'India', stateOrRegion: '', startDate: '', endDate: '' })
    setStatusMessage('Address period added locally for gap/overlap checking.')
  }

  const handleRemoveAddressEntry = (id) => {
    setDraft((prev) => ({
      ...prev,
      addressEntries: prev.addressEntries.filter((e) => e.id !== id),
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
      `indian-pcc-checklist-${resolution.destinationCode || 'general'}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    )
    setStatusMessage(ok ? 'Exported sanitized JSON checklist.' : 'Export preview generated (download unavailable).')
  }

  const handleExportMarkdown = () => {
    const md = buildTimelineMarkdown({ draft, resolution, referenceDate })
    const ok = safeDownloadText(
      `indian-pcc-timeline-${resolution.destinationCode || 'general'}.md`,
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

  return (
    <div
      className={`pcc-shell ${lowBandwidth ? 'pcc-low-bandwidth' : ''}`}
      data-testid="indian-pcc-workflow"
    >
      <a href="#pcc-main-content" className="pcc-skip-link">
        Skip to PCC workflow content
      </a>

      <header className="pcc-header">
        <div>
          <p className="pcc-eyebrow">Civic-Help-Setu · Overseas Preparation Guide</p>
          <h1 id={headingId} className="pcc-title">
            Indian Police Clearance Certificate (PCC) for Overseas Use
          </h1>
          <p className="pcc-subtitle">
            Purpose-specific preparation guide separating Indian central rules, State/UT police
            procedures, destination-country receiving laws, and private-provider policies.
          </p>
        </div>
        <div className="pcc-header-controls pcc-no-print">
          <button
            type="button"
            className="pcc-btn pcc-btn-secondary"
            aria-pressed={lowBandwidth}
            onClick={() => setLowBandwidth((v) => !v)}
          >
            {lowBandwidth ? 'Standard view' : 'Low-bandwidth mode'}
          </button>
          <button
            type="button"
            className="pcc-btn pcc-btn-secondary"
            aria-expanded={showGlossary}
            onClick={() => setShowGlossary((v) => !v)}
          >
            {showGlossary ? 'Hide glossary' : 'Glossary'}
          </button>
          <button type="button" className="pcc-btn pcc-btn-secondary" onClick={handlePrint}>
            Print checklist
          </button>
        </div>
      </header>

      {/* Mandatory non-guarantee & privacy notice */}
      <section className="pcc-disclaimer" aria-label="Important scope and privacy notices">
        <strong>Read before preparing:</strong>
        <ul>
          {DISCLAIMER_STATEMENTS.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </section>

      {/* Live status & error banners */}
      {isOffline && (
        <div className="pcc-banner pcc-banner-offline" role="alert">
          <strong>Offline mode:</strong> You are currently offline. Local checklist planning and
          cached guidance still work, but external official links require an internet connection to
          verify live updates.
        </div>
      )}

      {resolution.staleSourceIds.length > 0 && (
        <div className="pcc-banner pcc-banner-stale" role="status" aria-live="polite">
          <strong>Stale-content warning:</strong> {resolution.staleSourceIds.length} cited source(s)
          exceed the 90-day verification threshold. Re-verify directly on the official portal before
          acting.
        </div>
      )}

      {resolution.conflicts.length > 0 && (
        <div className="pcc-banner pcc-banner-conflict" role="alert">
          <strong>Conflicting-source nuance detected:</strong>{' '}
          {resolution.guidance?.conflictDetails?.summary}{' '}
          {resolution.guidance?.conflictDetails?.recommendedAction}
        </div>
      )}

      {resolution.status === 'unsupported' && (
        <div className="pcc-banner pcc-banner-unsupported" role="alert">
          <strong>Unsupported destination ({resolution.destinationCode}):</strong> This country is
          not yet curated. We do not fabricate or generalise foreign legal rules. Check the official
          HCCH status table and the destination authority directly.
        </div>
      )}

      {errorMessage && (
        <div className="pcc-banner pcc-banner-error" role="alert">
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div className="pcc-banner pcc-banner-info" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      {/* Optional Plain-Language Glossary */}
      {showGlossary && (
        <section className="pcc-card" aria-label="Plain-language PCC glossary">
          <h2>Plain-Language Glossary</h2>
          <dl className="pcc-glossary">
            {PCC_GLOSSARY.map((item) => (
              <div key={item.term} className="pcc-glossary-item">
                <dt>{item.term}</dt>
                <dd>{item.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Keyboard-accessible workflow step tabs */}
      <nav aria-label="PCC workflow steps" className="pcc-no-print">
        <div className="pcc-tabs" role="tablist" aria-label="Preparation steps">
          {WORKFLOW_STEPS.map((step, index) => {
            const active = draft.workflowState === step.id
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                id={`pcc-tab-${step.id}`}
                aria-selected={active}
                aria-controls={`pcc-panel-${step.id}`}
                tabIndex={active ? 0 : -1}
                className={`pcc-tab ${active ? 'pcc-tab-active' : ''}`}
                onClick={() => handleStepSelect(step.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                <span className="pcc-tab-num">{index + 1}</span>
                <span>{lowBandwidth ? step.shortLabel : step.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <main id="pcc-main-content" className="pcc-main">
        {/* Step 1: Scope & Route */}
        {draft.workflowState === WORKFLOW_STATES.SELECT_SCOPE && (
          <section
            id={`pcc-panel-${WORKFLOW_STATES.SELECT_SCOPE}`}
            role="tabpanel"
            aria-labelledby={`pcc-tab-${WORKFLOW_STATES.SELECT_SCOPE}`}
            className="pcc-card"
          >
            <h2>1. Select Country Pair, Purpose & Application Channel</h2>
            <p className="pcc-muted">
              Choose the destination country requesting the PCC and where you currently reside. No
              personal identifiers are requested.
            </p>

            <div className="pcc-form-grid">
              <div className="pcc-field">
                <label htmlFor="pcc-destination">Destination country</label>
                <select
                  id="pcc-destination"
                  value={draft.destinationCode}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, destinationCode: e.target.value }))
                  }
                >
                  <option value="">-- Select destination country --</option>
                  {ALL_DESTINATION_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.name}
                      {opt.supported ? '' : ' (unsupported)'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pcc-field">
                <label htmlFor="pcc-purpose">Purpose</label>
                <select
                  id="pcc-purpose"
                  value={draft.purpose}
                  onChange={(e) => setDraft((prev) => ({ ...prev, purpose: e.target.value }))}
                >
                  {PCC_PURPOSES.map((purpose) => (
                    <option key={purpose.id} value={purpose.id}>
                      {purpose.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pcc-field">
                <label htmlFor="pcc-location">Current residence</label>
                <select
                  id="pcc-location"
                  value={draft.applicantLocation}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, applicantLocation: e.target.value }))
                  }
                >
                  {APPLICANT_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {resolution.status === 'empty' ? (
              <div className="pcc-empty-state" role="status">
                <h3>No destination selected yet</h3>
                <p>
                  Select a destination country above to view scoped authentication requirements,
                  conflicting-source notices, and verified primary source links.
                </p>
              </div>
            ) : (
              <div className="pcc-summary-box">
                <div className="pcc-summary-header">
                  <h3>
                    Route: IN → {resolution.destinationName} ({resolution.pairKey})
                  </h3>
                  <span className={`pcc-badge pcc-badge-${resolution.confidenceState}`}>
                    {CONFIDENCE_LABELS[resolution.confidenceState]}
                  </span>
                </div>
                <p>
                  <strong>Filing channel:</strong> {resolution.applicationChannel}
                </p>
                <p>
                  <strong>Purpose guidance:</strong> {resolution.guidance?.purposeGuidance}
                </p>
                <p>
                  <strong>Next step:</strong> {resolution.nextActionNote}
                </p>
                {resolution.guidance?.unknowns?.length > 0 && (
                  <div className="pcc-unknowns">
                    <strong>Explicit unknowns (verify directly):</strong>
                    <ul>
                      {resolution.guidance.unknowns.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="pcc-step-actions pcc-no-print">
              <button
                type="button"
                className="pcc-btn pcc-btn-primary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.ADDRESS_HISTORY)}
              >
                Continue to Address History
              </button>
            </div>
          </section>
        )}

        {/* Step 2: Address History */}
        {draft.workflowState === WORKFLOW_STATES.ADDRESS_HISTORY && (
          <section
            id={`pcc-panel-${WORKFLOW_STATES.ADDRESS_HISTORY}`}
            role="tabpanel"
            aria-labelledby={`pcc-tab-${WORKFLOW_STATES.ADDRESS_HISTORY}`}
            className="pcc-card"
          >
            <h2>2. Address History Preparation (Non-Sensitive Labels Only)</h2>
            <p className="pcc-muted">
              Track chronological periods to spot gaps or overlaps locally before completing your
              official application. Use short labels like &ldquo;Pune apartment&rdquo; &mdash; never
              enter street numbers, Aadhaar, PAN, passport numbers, passwords, or OTPs.
            </p>

            <form onSubmit={handleAddAddressEntry} className="pcc-form-grid pcc-no-print">
              <div className="pcc-field">
                <label htmlFor="addr-label">Short label</label>
                <input
                  id="addr-label"
                  type="text"
                  placeholder="e.g., Bengaluru PG"
                  value={newEntry.label}
                  onChange={(e) => setNewEntry((prev) => ({ ...prev, label: e.target.value }))}
                />
              </div>
              <div className="pcc-field">
                <label htmlFor="addr-country">Country</label>
                <input
                  id="addr-country"
                  type="text"
                  value={newEntry.country}
                  onChange={(e) => setNewEntry((prev) => ({ ...prev, country: e.target.value }))}
                />
              </div>
              <div className="pcc-field">
                <label htmlFor="addr-state">State / Region (optional)</label>
                <input
                  id="addr-state"
                  type="text"
                  placeholder="e.g., Maharashtra"
                  value={newEntry.stateOrRegion}
                  onChange={(e) =>
                    setNewEntry((prev) => ({ ...prev, stateOrRegion: e.target.value }))
                  }
                />
              </div>
              <div className="pcc-field">
                <label htmlFor="addr-start">Start date</label>
                <input
                  id="addr-start"
                  type="date"
                  value={newEntry.startDate}
                  onChange={(e) => setNewEntry((prev) => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div className="pcc-field">
                <label htmlFor="addr-end">End date</label>
                <input
                  id="addr-end"
                  type="date"
                  value={newEntry.endDate}
                  onChange={(e) => setNewEntry((prev) => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
              <div className="pcc-field pcc-field-btn">
                <button type="submit" className="pcc-btn pcc-btn-primary">
                  Add period
                </button>
              </div>
            </form>

            {addressValidation.empty ? (
              <div className="pcc-empty-state">
                <p>No address periods added yet. Add at least one period to check continuity.</p>
              </div>
            ) : (
              <>
                <ul className="pcc-list">
                  {addressValidation.sortedEntries.map((entry) => (
                    <li key={entry.id} className="pcc-list-row">
                      <div>
                        <strong>{entry.label}</strong> &middot; {entry.country}
                        {entry.stateOrRegion ? ` (${entry.stateOrRegion})` : ''}
                        <div className="pcc-muted">
                          {entry.startDate} to {entry.endDate}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="pcc-btn pcc-btn-secondary pcc-no-print"
                        onClick={() => handleRemoveAddressEntry(entry.id)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>

                {addressValidation.gaps.length > 0 && (
                  <div className="pcc-banner pcc-banner-stale" role="alert">
                    <strong>Gap(s) detected:</strong>
                    <ul>
                      {addressValidation.gaps.map((g) => (
                        <li key={`${g.fromDate}-${g.toDate}`}>{g.message}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {addressValidation.overlaps.length > 0 && (
                  <div className="pcc-banner pcc-banner-info" role="status">
                    <strong>Overlap(s) detected:</strong>
                    <ul>
                      {addressValidation.overlaps.map((o) => (
                        <li key={`${o.firstLabel}-${o.secondLabel}`}>{o.message}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {addressValidation.sensitiveWarnings.length > 0 && (
                  <div className="pcc-banner pcc-banner-error" role="alert">
                    {addressValidation.sensitiveWarnings.map((w) => (
                      <div key={w.entryId}>{w.message}</div>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="pcc-step-actions pcc-no-print">
              <button
                type="button"
                className="pcc-btn pcc-btn-secondary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.SELECT_SCOPE)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcc-btn pcc-btn-primary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.APPOINTMENT_READINESS)}
              >
                Continue to Readiness Checklist
              </button>
            </div>
          </section>
        )}

        {/* Step 3: Appointment Readiness */}
        {draft.workflowState === WORKFLOW_STATES.APPOINTMENT_READINESS && (
          <section
            id={`pcc-panel-${WORKFLOW_STATES.APPOINTMENT_READINESS}`}
            role="tabpanel"
            aria-labelledby={`pcc-tab-${WORKFLOW_STATES.APPOINTMENT_READINESS}`}
            className="pcc-card"
          >
            <h2>
              3. Appointment Readiness Checklist ({completedChecklistCount}/
              {APPOINTMENT_READINESS_ITEMS.length})
            </h2>
            <p className="pcc-muted">
              Check items off locally as you prepare. Never upload document scans here.
            </p>

            <ul className="pcc-checklist">
              {APPOINTMENT_READINESS_ITEMS.map((item) => {
                const layerMeta = JURISDICTION_LAYER_META[item.jurisdictionLayer]
                const src = PCC_SOURCE_MAP[item.sourceId]
                const checked = Boolean(draft.checkedItems?.[item.id])
                return (
                  <li key={item.id} className="pcc-checklist-item">
                    <label className="pcc-checkbox-label">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleChecklist(item.id)}
                      />
                      <span>
                        <strong>{item.label}</strong>
                        <span className="pcc-tag">{layerMeta?.shortLabel}</span>
                      </span>
                    </label>
                    <p className="pcc-muted">{item.notes}</p>
                    {src && (
                      <p className="pcc-source-inline">
                        Source: <OfficialLink url={src.canonicalUrl}>{src.title}</OfficialLink>{' '}
                        (verified {src.lastVerifiedDate})
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>

            <div className="pcc-step-actions pcc-no-print">
              <button
                type="button"
                className="pcc-btn pcc-btn-secondary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.ADDRESS_HISTORY)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcc-btn pcc-btn-primary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.STATUS_INTERPRETATION)}
              >
                Continue to Status Interpretation
              </button>
            </div>
          </section>
        )}

        {/* Step 4: Status Interpretation */}
        {draft.workflowState === WORKFLOW_STATES.STATUS_INTERPRETATION && (
          <section
            id={`pcc-panel-${WORKFLOW_STATES.STATUS_INTERPRETATION}`}
            role="tabpanel"
            aria-labelledby={`pcc-tab-${WORKFLOW_STATES.STATUS_INTERPRETATION}`}
            className="pcc-card"
          >
            <h2>4. Status Interpretation Guide</h2>
            <p className="pcc-muted">
              Select the closest general status wording shown on the official portal. Do not paste
              private ARN or passport numbers.
            </p>

            <div className="pcc-field">
              <label htmlFor="pcc-status-select">Portal status category</label>
              <select
                id="pcc-status-select"
                value={draft.selectedStatusId}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, selectedStatusId: e.target.value }))
                }
              >
                {STATUS_INTERPRETATION_GUIDE.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.portalLabel}
                  </option>
                ))}
              </select>
            </div>

            {selectedStatus && (
              <div className="pcc-summary-box">
                <h3>{selectedStatus.portalLabel}</h3>
                <p>
                  <strong>What this means:</strong> {selectedStatus.plainMeaning}
                </p>
                <p>
                  <strong>Recommended next step:</strong> {selectedStatus.recommendedNextStep}
                </p>
                <p className="pcc-muted">
                  <strong>Limitation / uncertainty:</strong> {selectedStatus.uncertaintyNote}
                </p>
                {PCC_SOURCE_MAP[selectedStatus.sourceId] && (
                  <p className="pcc-source-inline">
                    Primary source:{' '}
                    <OfficialLink url={PCC_SOURCE_MAP[selectedStatus.sourceId].canonicalUrl}>
                      {PCC_SOURCE_MAP[selectedStatus.sourceId].title}
                    </OfficialLink>{' '}
                    (verified {PCC_SOURCE_MAP[selectedStatus.sourceId].lastVerifiedDate})
                  </p>
                )}
              </div>
            )}

            <div className="pcc-step-actions pcc-no-print">
              <button
                type="button"
                className="pcc-btn pcc-btn-secondary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.APPOINTMENT_READINESS)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcc-btn pcc-btn-primary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.AUTHENTICATION_PATHWAY)}
              >
                Continue to Authentication Pathway
              </button>
            </div>
          </section>
        )}

        {/* Step 5: Destination Authentication Pathway */}
        {draft.workflowState === WORKFLOW_STATES.AUTHENTICATION_PATHWAY && (
          <section
            id={`pcc-panel-${WORKFLOW_STATES.AUTHENTICATION_PATHWAY}`}
            role="tabpanel"
            aria-labelledby={`pcc-tab-${WORKFLOW_STATES.AUTHENTICATION_PATHWAY}`}
            className="pcc-card"
          >
            <h2>5. Destination-Country Authentication Pathway</h2>
            {resolution.status === 'empty' ? (
              <div className="pcc-empty-state">
                <p>Select a destination country in Step 1 to see its authentication pathway.</p>
              </div>
            ) : (
              <div className="pcc-summary-box">
                <p>
                  <strong>Destination:</strong> {resolution.destinationName} ({resolution.pairKey})
                </p>
                <p>
                  <strong>Hague Apostille Convention:</strong> {resolution.guidance?.hagueNote}
                </p>
                <p>
                  <strong>Authentication pathway:</strong>{' '}
                  <code>{resolution.guidance?.authenticationPathway}</code>
                </p>
                <p>{resolution.guidance?.authenticationSummary}</p>
                {resolution.guidance?.translationNote && (
                  <p>
                    <strong>Translation note:</strong> {resolution.guidance.translationNote}
                  </p>
                )}
                <p>
                  <strong>State police note (separate from foreign law):</strong>{' '}
                  {resolution.guidance?.stateProcedureNote}
                </p>
                <p>
                  <strong>Fee & tax note:</strong> {resolution.guidance?.taxAndFeeNote}
                </p>
                {resolution.guidance?.privateProviderNotes?.length > 0 && (
                  <div>
                    <strong>Private-provider distinction (non-law):</strong>
                    <ul>
                      {resolution.guidance.privateProviderNotes.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="pcc-step-actions pcc-no-print">
              <button
                type="button"
                className="pcc-btn pcc-btn-secondary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.STATUS_INTERPRETATION)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcc-btn pcc-btn-primary"
                onClick={() => handleStepSelect(WORKFLOW_STATES.CHECKLIST_READY)}
              >
                Continue to Export & Privacy Controls
              </button>
            </div>
          </section>
        )}

        {/* Step 6: Checklist & Export / Save-Resume / Retention / Consent */}
        {draft.workflowState === WORKFLOW_STATES.CHECKLIST_READY && (
          <section
            id={`pcc-panel-${WORKFLOW_STATES.CHECKLIST_READY}`}
            role="tabpanel"
            aria-labelledby={`pcc-tab-${WORKFLOW_STATES.CHECKLIST_READY}`}
            className="pcc-card"
          >
            <h2>6. Save, Retention Controls, Printable Checklist & Export</h2>
            <p className="pcc-muted">
              Progress stays in your browser only. Exports omit sensitive fields and private notes.
            </p>

            <div className="pcc-form-grid">
              <div className="pcc-field">
                <label htmlFor="pcc-retention">Local retention control</label>
                <select
                  id="pcc-retention"
                  value={draft.retentionId}
                  onChange={(e) => setDraft((prev) => ({ ...prev, retentionId: e.target.value }))}
                >
                  {RETENTION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pcc-action-row pcc-no-print">
              <button type="button" className="pcc-btn pcc-btn-primary" onClick={handleSaveDraft}>
                Save draft locally
              </button>
              <button type="button" className="pcc-btn pcc-btn-secondary" onClick={handlePrint}>
                Print checklist
              </button>
              <button type="button" className="pcc-btn pcc-btn-secondary" onClick={handleExportJson}>
                Export JSON
              </button>
              <button
                type="button"
                className="pcc-btn pcc-btn-secondary"
                onClick={handleExportMarkdown}
              >
                Export Timeline (.md)
              </button>
              <button type="button" className="pcc-btn pcc-btn-danger" onClick={handleClearDraft}>
                Clear saved data
              </button>
            </div>

            {draft.savedAt && (
              <p className="pcc-muted">
                Last saved locally: {draft.savedAt.slice(0, 19).replace('T', ' ')} UTC
                {draft.expiresAt ? ` · Expires: ${draft.expiresAt.slice(0, 10)}` : ' · Session only'}
              </p>
            )}

            <div className="pcc-summary-box pcc-no-print">
              <h3>Consent-Based Shareable Summary</h3>
              <label className="pcc-checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(draft.consentToShare)}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, consentToShare: e.target.checked }))
                  }
                />
                <span>
                  I opt in to generating a minimal, non-sensitive summary (no address labels, no
                  IDs, no URL parameters).
                </span>
              </label>
              <div className="pcc-action-row">
                <button
                  type="button"
                  className="pcc-btn pcc-btn-secondary"
                  onClick={handleGenerateShareSummary}
                >
                  Generate summary
                </button>
              </div>
              {sharePreview && (
                <pre className="pcc-share-preview" aria-live="polite">
                  {sharePreview}
                </pre>
              )}
            </div>
          </section>
        )}

        {/* Separated 4-Layer Official Source Panel (always visible for transparency & auditability) */}
        <section className="pcc-card" aria-label="Rule layers and cited official sources">
          <h2>Rule Layers & Cited Sources</h2>
          <p className="pcc-muted">
            Every material rule cites its issuing authority, effective date (where published),
            last-verified date, version history, and reviewer notes.
          </p>

          <div className="pcc-layers-grid">
            {Object.values(JURISDICTION_LAYERS).map((layerId) => {
              const meta = JURISDICTION_LAYER_META[layerId]
              const sources = resolution.sourcesByLayer?.[layerId] ?? []
              return (
                <article key={layerId} className="pcc-layer-card">
                  <div className="pcc-layer-header">
                    <h3>{meta.label}</h3>
                    <span className={`pcc-tag ${meta.isBindingLaw ? '' : 'pcc-tag-private'}`}>
                      {meta.isBindingLaw ? 'Government / Official' : 'Private Policy (Non-Law)'}
                    </span>
                  </div>
                  <p className="pcc-muted">{meta.plainSummary}</p>
                  {sources.length === 0 ? (
                    <p className="pcc-muted">No sources loaded for this layer.</p>
                  ) : (
                    <ul className="pcc-source-list">
                      {sources.map((src) => {
                        const fresh = freshnessBySourceId[src.id]
                        return (
                          <li key={src.id} className="pcc-source-item">
                            <div>
                              <OfficialLink url={src.canonicalUrl}>{src.title}</OfficialLink>
                            </div>
                            <div className="pcc-source-meta">
                              Authority: {src.issuingAuthority}
                              {src.effectiveDate ? ` · Effective: ${src.effectiveDate}` : ''}
                              {' · '}Verified: {src.lastVerifiedDate} · v{src.version}
                            </div>
                            {fresh && fresh.state !== SOURCE_FRESHNESS_STATES.FRESH && (
                              <div className="pcc-source-warn">{fresh.warning}</div>
                            )}
                            {src.reviewerNotes?.length > 0 && (
                              <div className="pcc-reviewer-note">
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
      </main>
    </div>
  )
}

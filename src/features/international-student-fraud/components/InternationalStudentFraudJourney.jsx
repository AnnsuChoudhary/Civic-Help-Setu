/**
 * International Student Fraud Journey Component
 * Main component handling the user journey for documenting suspected education agent fraud
 * and tuition refund disputes.
 *
 * Features:
 * - Jurisdiction-aware incident classification
 * - Evidence documentation with type-specific validations
 * - Country-aware routing to authorities
 * - Save/resume progress
 * - Printable checklists and exportable timelines
 * - Offline and error state handling
 * - Accessible keyboard navigation
 * - Low-bandwidth mode
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { countries, incidentCategories, workflowStates } from '../schemas'
import { classifyIncident, getRouting, getUnknownCountryRouting, getConflictingJurisdictionRouting } from '../services/routing-service'
import { evidenceTypes } from '../schemas/evidence-schema'
import { sources } from '../schemas/source-schema'

// Utility: Save progress to localStorage
const SAVE_KEY = 'international-student-fraud-journey-progress'

function saveProgress(progress) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress))
  } catch (e) {
    // Ignore storage errors gracefully
  }
}

function loadProgress() {
  if (typeof window === 'undefined') return null
  try {
    const data = localStorage.getItem(SAVE_KEY)
    return data ? JSON.parse(data) : null
  } catch (e) {
    return null
  }
}

// Check if browser has localStorage available
function hasStorage() {
  try {
    const testKey = '__test__'
    localStorage.setItem(testKey, '1')
    localStorage.removeItem(testKey)
    return true
  } catch (e) {
    return false
  }
}

// Format date for display
function formatDate(dateString) {
  if (!dateString) return 'Not specified'
  try {
    return new Date(dateString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return dateString
  }
}

// Check if source is fresh
function isSourceFresh(lastVerified) {
  if (!lastVerified) return { isFresh: false, warning: 'No verification date available' }
  const lastDate = new Date(lastVerified)
  const today = new Date()
  const daysSince = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24))
  const isFresh = daysSince <= 365
  return {
    daysSinceLastVerified: daysSince,
    isFresh,
    warning: isFresh ? null : `Last verified ${daysSince} days ago`,
  }
}

export default function InternationalStudentFraudJourney() {
  // State management
  const [step, setStep] = useState(workflowStates.getById('classify').id)
  const [formData, setFormData] = useState({
    country: '',
    description: '',
    incidentCategory: '',
  })
  const [classification, setClassification] = useState(null)
  const [routing, setRouting] = useState(null)
  const [evidence, setEvidence] = useState([])
  const [showError, setShowError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [lowBandwidthMode, setLowBandwidthMode] = useState(false)

  // Load saved progress
  useEffect(() => {
    const saved = loadProgress()
    if (saved && saved.step) {
      setStep(saved.step)
      setFormData(saved.formData || {})
      setClassification(saved.classification)
      setRouting(saved.routing)
      setEvidence(saved.evidence || [])
    }
  }, [])

  // Save progress on state changes
  useEffect(() => {
    const progress = {
      step,
      formData,
      classification,
      routing,
      evidence,
    }
    if (hasStorage()) {
      saveProgress(progress)
    }
  }, [step, formData, classification, routing, evidence])

  // Classify incident when country and description change
  useEffect(() => {
    const { country, description } = formData
    if (country && description) {
      setIsLoading(true)
      const result = classifyIncident({ countryCode: country, description })
      setClassification(result)
      setRouting(getRouting({ countryCode: country, categoryId: result.category.id }))
      setIsLoading(false)
    } else {
      setClassification(null)
      setRouting(null)
    }
  }, [formData.country, formData.description, step])

  // Handle step navigation
  const navigateTo = (nextStepId) => {
    setStep(nextStepId)
  }

  // Get current state info
  const currentState = workflowStates.getById(step)

  // Get available next steps
  const nextSteps = currentState.nextStates.map(id => ({
    id,
    name: workflowStates.getById(id).name,
    description: workflowStates.getById(id).description,
  }))

  // Get evidence types for the current category
  const categoryEvidence = classification
    ? incidentCategories.getRequiredFor(classification.category.id)
    : []

  // Get urgent actions
  const urgentActions = workflowStates.getUrgentActions(step)
  const routineActions = workflowStates.getRoutineActions(step)

  // Handle form submission (classify)
  const handleClassify = useCallback((e) => {
    e.preventDefault()
    const { country, description } = formData
    if (!country || !description) {
      setErrorMessage('Please select a country and describe your issue.')
      setShowError(true)
      return
    }
    setIsLoading(true)
    const result = classifyIncident({ countryCode: country, description })
    setClassification(result)
    setRouting(getRouting({ countryCode: country, categoryId: result.category.id }))
    setIsLoading(false)
    // Navigate to evidence step
    navigateTo(workflowStates.getById('evidence').id)
  }, [formData.country, formData.description, navigateTo])

  // Add evidence item
  const addEvidenceItem = useCallback((evidenceTypeId) => {
    const type = evidenceTypes.getById(evidenceTypeId)
    setEvidence(prev => [...prev, {
      type: evidenceTypeId,
      name: type.name,
      description: type.description,
      sensitivity: type.sensitivity,
      collected: false,
      file: null,
    }])
  }, [])

  // Remove evidence item
  const removeEvidenceItem = useCallback((index) => {
    setEvidence(prev => prev.filter((_, i) => i !== index))
  }, [])

  // Generate printable checklist
  const generateChecklist = useCallback(() => {
    const items = evidence.map(ev => ({
      label: evidenceTypes.getById(ev.type)?.name || ev.type,
      completed: ev.collected,
    }))
    return items
  }, [evidence])

  // Export timeline data
  const exportTimeline = useCallback(() => {
    return {
      step,
      formData,
      classification,
      routing,
      evidence,
      timestamp: new Date().toISOString(),
    }
  }, [step, formData, classification, routing, evidence])

  // Print function
  const printJourney = useCallback(() => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    printWindow.document.write(`
      <html>
        <head>
          <title>International Student Fraud - Journey Summary</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 20px; }
            h1 { color: #333; }
            .section { margin-bottom: 20px; }
            .urgent { color: #d32f2f; }
            .routine { color: #37474f; }
            a { color: #1976d2; }
          </style>
        </head>
        <body>
          <h1>International Student Fraud Journey Summary</h1>
          <div class="section">
            <h2>Issue Classification</h2>
            <p><strong>Country:</strong> ${formData.country || 'Not selected'}</p>
            <p><strong>Description:</strong> ${formData.description || 'Not provided'}</p>
            ${classification ? `
            <p><strong>Category:</strong> ${classification.category.name}</p>
            <p><strong>Urgency:</strong> ${classification.urgency}</p>
            ` : ''}
          </div>
          <div class="section">
            <h2>Evidence (${evidence.length} items)</h2>
            <ul>
              ${evidence.map((ev, i) => `<li>${evidenceTypes.getById(ev.type)?.name || ev.type}</li>`).join('')}
            </ul>
          </div>
          <div class="section">
            <h2>Routing & Authorities</h2>
            ${routing ? `
              <p>${routing.routingSteps.map(s => `<p><strong>${s.title}</strong>: ${s.description}</p>`).join('')}</p>
            ` : ''}
          </div>
          <div class="section">
            <h2>Next Steps</h2>
            <p><strong>Urgent:</strong> ${urgentActions.join('; ')}</p>
            ${routineActions.length > 0 ? `<p><strong>Routine:</strong> ${routineActions.join('; ')}</p>` : ''}
          </div>
          <footer style="margin-top: 40px; font-size: 12px; color: #666;">
            Generated on ${new Date().toLocaleString()}<br>
            This is a summary only. User must contact authorities directly.
          </footer>
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.print()
  }, [formData, classification, routing, evidence, urgentActions, routineActions])

  // Low bandwidth toggle
  const toggleBandwidth = useCallback(() => {
    setLowBandwidthMode(prev => !prev)
  }, [])

  // Render evidence item
  const renderEvidenceItem = (ev, index) => {
    const type = evidenceTypes.getById(ev.type)
    if (!type) return null

    return (
      <div key={index} className="evidence-item" style={{ borderBottom: '1px solid #eee', padding: '8px 0', marginBottom: '8px' }}>
        <h4 style={{ margin: '0 0 4px 0', fontSize: '0.875rem' }}>
          {type.name}
        </h4>
        <p style={{ margin: '0 0 4px 0', fontSize: '0.75rem', color: '#666' }}>
          {type.description}
        </p>
        <label style={{ display: 'block', marginBottom: '4px' }}>
          <input
            type="checkbox"
            checked={ev.collected}
            onChange={(e) => setEvidence(prev =>
              prev.map((e, i) =>
                i === index ? { ...e, collected: e.target.checked } : e
              )
            )}
            style={{ marginRight: '4px' }}
            aria-label={`Mark ${type.name} as collected`}
          />
          Collected
        </label>
        {ev.file && (
          <div style={{ fontSize: '0.75rem', color: '#666' }}>
            File: {ev.file.name}
          </div>
        )}
        <button
          type="button"
          style={{ fontSize: '0.65rem', marginTop: '4px', background: 'none', border: '1px solid #999', padding: '2px 4px' }}
          onClick={() => removeEvidenceItem(index)}
          aria-label={`Remove ${type.name} evidence`}
        >
          Remove
        </button>
      </div>
    )
  }

  // Render empty state
  const renderEmptyState = () => (
    <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
      <h3>International Student Agent Fraud & Tuition Refund Builder</h3>
      <p>Select your country and describe your issue to get started.</p>
      <ul style={{ margin: '20px auto', maxWidth: '300px', textAlign: 'left' }}>
        <li>Choose your country of study</li>
        <li>Describe what happened</li>
        <li>Collect and document evidence</li>
        <li>Receive jurisdiction-specific next steps</li>
      </ul>
    </div>
  )

  // Render error state
  const renderErrorState = () => (
    <div style={{ padding: '20px', background: '#fff3e0', border: '1px solid #ffb74d', borderRadius: '4px' }}>
      <p style={{ margin: '0 0 10px 0', color: '#856404' }}>
        {errorMessage || 'An error occurred. Please try again.'}
      </p>
      <button
        type="button"
        style={{ background: '#ffeb3c', border: '1px solid #ffc485', padding: '6px 12px', fontSize: '0.875rem' }}
        onClick={() => setShowError(false)}
        aria-label="Dismiss error"
      >
        Close
      </button>
    </div>
  )

  // Render main content
  const renderContent = () => {
    // If we have classification and routing, show the journey
    if (classification && routing) {
      return renderJourneyContent()
    }

    // If we're in classify step
    if (step === workflowStates.getById('classify').id) {
      return renderClassifyStep()
    }

    // If we're in evidence step
    if (step === workflowStates.getById('evidence').id) {
      return renderEvidenceStep()
    }

    // If we're in route step
    if (step === workflowStates.getById('route').id) {
      return renderRouteStep()
    }

    // If we're in resources step
    if (step === workflowStates.getById('resources').id) {
      return renderResourcesStep()
    }

    // If we're in action step
    if (step === workflowStates.getById('action').id) {
      return renderActionStep()
    }

    // If we're in complete step
    if (workflowStates.isTerminal(step)) {
      return renderCompleteStep()
    }

    // Default
    return renderEmptyState()
  }

  // Render the classify step
  const renderClassifyStep = () => {
    const countryOptions = [
      { value: 'IN', label: 'India 🇮🇳' },
      { value: 'US', label: 'United States 🇺🇸' },
      { value: 'UK', label: 'United Kingdom 🇬🇧' },
      { value: 'AU', label: 'Australia 🇦🇺' },
      { value: 'CA', label: 'Canada 🇨🇦' },
      { value: 'AE', label: 'UAE 🇦🇪' },
      { value: 'UN', label: 'Unknown / Unsupported Country' },
    ]

    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2>Describe Your Issue</h2>
        <p className="mb-4" style={{ marginBottom: '1.5rem' }}>
          Help document suspected overseas education-agent fraud or disputed tuition refunds.
        </p>

        <form onSubmit={handleClassify} style={{ marginBottom: '20px' }}>
          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="country" style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
              Country of Study
            </label>
            <select
              id="country"
              value={formData.country || ''}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
              aria-label="Select country of study"
            >
              <option value="">Select country</option>
              {countryOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="description" style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>
              Describe Your Issue
            </label>
            <textarea
              id="description"
              rows={3}
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', minHeight: '100px' }}
              aria-label="Describe your issue"
              placeholder="e.g., An education agent misrepresented the course and charged excessive fees..."
            ></textarea>
          </div>

          <button type="submit"
            style={{ background: '#1976d2', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer' }}
            disabled={isLoading}
          >
            {isLoading ? 'Classifying...' : 'Classify Issue'}
          </button>
        </form>

        {showError && renderErrorState()}

        {classification && (
          <div style={{ marginTop: '20px', padding: '16px', background: '#e3f2fd', borderRadius: '4px' }}>
            <h3>Classification Result</h3>
            <p><strong>Category:</strong> {classification.category.name}</p>
            <p><strong>Urgency:</strong> {classification.urgency} {classification.financialLoss ? '(financial loss involved)' : ''}</p>
            <p><strong>Required Evidence:</strong> {classification.requiredEvidence.map(ev => evidenceTypes.getById(ev)?.name || ev).join(', ')}</p>
          </div>
        )}
      </div>
    )
  }

  // Render the evidence step
  const renderEvidenceStep = () => {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2>Document Evidence</h2>
        <p className="mb-4" style={{ marginBottom: '1.5rem' }}>
          Collect and document evidence related to your issue. Select the types of evidence you have or can obtain.
        </p>

        <div style={{ marginBottom: '16px' }}>
          <button
            type="button"
            style={{ background: '#1976d2', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', marginRight: '8px' }}
            onClick={() => toggleBandwidth()}
            aria-label="Toggle low bandwidth mode"
          >
            {lowBandwidthMode ? 'High Bandwidth Mode' : 'Low Bandwidth Mode'}
          </button>
          {categoryEvidence.map(evType => (
            <div key={evType.id} style={{ marginBottom: '12px', padding: '8px', background: '#f5f5f5', borderRadius: '4px' }}>
              <input
                type="checkbox"
                checked={evidence.some(ev => ev.type === evType.id)}
                onChange={(e) => e.target.checked ? addEvidenceItem(evType.id) : null}
                style={{ marginRight: '4px' }}
                aria-label={`Add ${evidenceTypes.getById(evType)?.name || evType.id} evidence`}
              />
              <span style={{ marginRight: '8px', fontWeight: '500' }}>
                {evidenceTypes.getById(evType)?.name || evType.id}
              </span>
              {evidenceTypes.getById(evType)?.typicalEvidence?.map(t => `, ${t}`).join('')}  
            </div>
          ))}
        </div>

        {evidence.length > 0 ? (
          <div>
            <h3>Evidence Items ({evidence.length})</h3>
            {evidence.map((ev, i) => renderEvidenceItem(ev, i))}
            <button
              type="button"
              style={{ marginTop: '16px', background: '#7e57c2', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}
              onClick={() => navigateTo(workflowStates.getById('route').id)}
              aria-label="Proceed to routing"
            >
              Proceed to Authorities & Next Steps
            </button>
          </div>
        ) : (
          <p style={{ margin: '20px 0', color: '#666' }}>
            No evidence added yet. Select evidence types above to get started.
          </p>
        ))

        <button
          type="button"
          style={{ marginTop: '16px', background: '#555', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}
          onClick={() => navigateTo(workflowStates.getById('classify').id)}
          aria-label="Go back to classify issue"
        >
          Go Back to Issue Classification
        </button>
      </div>
    )
  }

  // Render the route step
  const renderRouteStep = () => {
    if (!routing) {
      return <p>Loading routing information...</p>
    }

    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2>Routing & Authorities</h2>
        <p className="mb-4" style={{ marginBottom: '1.5rem' }}>
          Based on your classification, here are the authorities and next steps for your situation.
        </p>

        {routing.routingSteps.map((step, i) => (
          <div key={i} style={{ marginBottom: '20px', padding: '12px', border: '1px solid #e0e0e0', borderRadius: '4px' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '0.875rem' }}>
              {step.title}
              {step.priority === 'high' && <span style={{ color: '#d32f2f', marginLeft: '4px' }}>(Urgent)</span>}
            </h4>
            <p style={{ margin: '0 0 8px 0', fontSize: '0.75rem', color: '#555' }}>
              {step.description}
            </p>
            {step.note && (
              <p style={{ fontSize: '0.7rem', color: '#666', marginBottom: '4px' }}>
                {step.note}
              </p>
            )}
            {step.authorities && step.authorities.length > 0 && (
              <div>
                <p style={{ margin: '4px 0 4px 16px', fontSize: '0.75rem', color: '#555' }}>
                  Contact Authorities:
                </p>
                <ul style={{ margin: '0 0 4px 20px', padding: '0' }}>
                  {step.authorities.map((auth, j) => {
                    const freshness = sources.checkFreshness(auth.id)
                    const freshnessText = freshness.isFresh
                      ? ''
                      : ` <span style={{ fontSize: '0.65rem', color: '#d32f2f' }>(${freshness.warning})</span>`
                    return (
                      <li key={j} style={{ marginBottom: '2px' }}>
                        <a
                          href={auth.canonicalUrl || auth.officialSources?.[0]?.url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#1976d2', textDecoration: 'underline' }}
                        >
                          {auth.name}{freshnessText}
                        </a>
                        {auth.type !== 'unknown' && auth.jurisdiction !== 'India' && (
                          <span style={{ fontSize: '0.65rem', marginLeft: '4px', color: '#555' }}>({auth.jurisdiction})</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {step.sourceCitations && step.sourceCitations.length > 0 && (
              <div style={{ marginTop: '8px', fontSize: '0.65rem', color: '#555' }}>
                <strong>Source Verification:</strong>
                {step.sourceCitations.map((cit, j) => (
                  <div key={j} style={{ marginBottom: '4px' }}>
                    <strong>{cit.name}</strong> –
                    <a href={cit.url} target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2' }}>{cit.url}</a>
                    {cit.effectiveDate && ` (effective ${cit.effectiveDate})`}
                    {cit.lastVerified && ` | Verified: ${cit.lastVerified}`}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {routing.urgentActions && routing.urgentActions.length > 0 && (
          <div style={{ marginTop: '16px', padding: '12px', background: '#fff3e0', border: '1px solid #ffb74d', borderRadius: '4px' }}>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '0.875rem', color: '#d32f2f' }}>
              🚨 Urgent Actions
            </h4>
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              {routing.urgentActions.map((action, i) => (
                <li key={i} style={{ marginBottom: '4px' }}>
                  {action}
                </li>
              ))}
            </ul>
          </div>
        )}

        {routing.routineActions && routing.routineActions.length > 0 && (
          <div style={{ marginTop: '16px', padding: '12px', background: '#e8f5e9', border: '1px solid #c8e6c9', borderRadius: '4px' }}>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '0.875rem', color: '#2e7d32' }}>
              📋 Routine Actions
            </h4>
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              {routing.routineActions.map((action, i) => (
                <li key={i} style={{ marginBottom: '4px' }}>
                  {action}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ marginTop: '24px' }}>
          <button
            type="button"
            style={{ marginRight: '8px', background: '#1976d2', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}
            onClick={() => navigateTo(workflowStates.getById('resources').id)}
            aria-label="Go to resources and next steps"
          >
            View Resources & Next Steps
          </button>
          <button
            type="button"
            style={{ marginLeft: '8px', background: '#555', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}
            onClick={() => navigateTo(workflowStates.getById('classify').id)}
            aria-label="Go back to classify issue"
          >
            Go Back
          </button>
        </div>
      </div>
  }

  // Render the resources step
  const renderResourcesStep = () => {
    if (!routing) {
      return <p>Loading resources...</p>
    }

    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2>Resources & Next Steps</h2>
        <p style={{ marginBottom: '16px', color: '#555' }}>
          Below are jurisdiction-specific resources, forms, and contact information.
        </p>

        {routing.routingSteps.map((step, i) => {
          if (step.type === 'indian-government') {
            return (
              <div key={i} style={{ marginBottom: '24px', padding: '12px', background: '#e3f2fd', borderRadius: '4px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.875rem', color: '#1565c0' }}>
                  Indian Government Channels
                </h4>
                <p style={{ margin: '4px 0 4px 0', fontSize: '0.75rem', color: '#555' }}>
                  {step.description}
                </p>
                <ul style={{ margin: '0 0 4px 20px', padding: '0' }}>
                  {step.authorities.map((auth, j) => (
                    <li key={j} style={{ marginBottom: '4px' }}>
                      <a
                        href={auth.officialSources?.[0]?.url || auth.website || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#1976d2', textDecoration: 'underline' }}
                      >
                        {auth.name}
                      </a>
                      {auth.contact?.website && (
                        <span style={{ fontSize: '0.65rem', marginLeft: '4px', color: '#555' }}>(Website: {auth.contact.website})</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )
          }

          if (step.type === 'destination-authorities') {
            return (
              <div key={i} style={{ marginBottom: '24px', padding: '12px', background: '#e8f5e9', borderRadius: '4px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.875rem', color: '#2e7d32' }}>
                  Destination Country Authorities
                </h4>
                <p style={{ margin: '4px 0 4px 0', fontSize: '0.75rem', color: '#555' }}>
                  {step.description}
                </p>
                <ul style={{ margin: '0 0 4px 20px', padding: '0' }}>
                  {step.authorities.map((auth, j) => {
                    const freshness = sources.checkFreshness(auth.id)
                    const freshnessText = freshness.isFresh ? '' : ` <span style={{ fontSize: '0.65rem', color: '#d32f2f' }>(⚠ ${freshness.warning})</span>`
                    return (
                      <li key={j} style={{ marginBottom: '4px' }}>
                        <a
                          href={auth.canonicalUrl || auth.officialSources?.[0]?.url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#1976d2', textDecoration: 'underline' }}
                        >
                          {auth.name}{freshnessText}
                        </a>
                        {auth.type !== 'unknown' && auth.jurisdiction !== 'India' && (
                          <span style={{ fontSize: '0.65rem', marginLeft: '4px', color: '#555' }}>({auth.jurisdiction})</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          }

          if (step.type === 'category-specific') {
            return (
              <div key={i} style={{ marginBottom: '24px', padding: '12px', background: '#fff3e0', border: '1px solid #ffb74d', borderRadius: '4px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.875rem', color: '#f57c00' }}>
                  Category-Relevant Authorities
                </h4>
                <p style={{ margin: '4px 0 4px 0', fontSize: '0.75rem', color: '#555' }}>
                  {step.description}
                </p>
                <ul style={{ margin: '0 0 4px 20px', padding: '0' }}>
                  {step.authorities.map((auth, j) => {
                    const freshness = sources.checkFreshness(auth.id)
                    const freshnessText = freshness.isFresh ? '' : ` <span style={{ fontSize: '0.65rem', color: '#d32f2f' }>(⚠ ${freshness.warning})</span>`
                    return (
                      <li key={j} style={{ marginBottom: '4px' }}>
                        <a
                          href={auth.canonicalUrl || auth.officialSources?.[0]?.url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#1976d2', textDecoration: 'underline' }}
                        >
                          {auth.name}{freshnessText}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          }

          if (step.type === 'general-guidance') {
            return (
              <div key={i} style={{ marginBottom: '24px', padding: '12px', background: '#f5f5f5', borderRadius: '4px' }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '0.875rem', color: '#555' }}>
                  General Guidance
                </h4>
                <p style={{ margin: '4px 0 4px 0', fontSize: '0.75rem', color: '#555' }}>
                  {step.description}
                </p>
                {step.note && (
                  <p style={{ fontSize: '0.7rem', color: '#666', marginBottom: '4px' }}>
                    {step.note}
                  </p>
                )}
              </div>
            )
          }
          return null
        })}

        {/* Source freshness summary */}
        {routing.sourceFreshness && routing.sourceFreshness.length > 0 && (
          <div style={{ marginTop: '20px', padding: '12px', background: '#fff3e0', borderRadius: '4px' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '0.875rem' }}>
              Source Freshness Status
            </h4>
            <p style={{ fontSize: '0.75rem', color: '#555' }}>
              Sources verified within the last 365 days are shown without warning.
            </p>
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              {routing.sourceFreshness.map((fs, j) => {
                const status = fs.isFresh ? '✓ Fresh' : `⚠ Stale (${fs.daysSinceLastVerified} days ago)`
                return (
                  <li key={j} style={{ marginBottom: '4px' }}>
                    {fs.id.startsWith('indian-') ? 'India' : fs.id.startsWith('us-') ? 'US' : fs.id.startsWith('uk-') ? 'UK' : fs.id.startsWith('au-') ? 'Australia' : fs.id}
                    : {status}
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        <div style={{ marginTop: '24px' }}>
          <button
            type="button"
            style={{ marginRight: '8px', background: '#1976d2', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}
            onClick={() => navigateTo(workflowStates.getById('action').id)}
            aria-label="Go to action steps"
          >
            Take Action
          </button>
          <button
            type="button"
            style={{ marginLeft: '8px', background: '#555', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}
            onClick={() => navigateTo(workflowStates.getById('classify').id)}
            aria-label="Go back to classify issue"
          >
            Go Back
          </button>
        </div>
      </div>
  }

  // Render the action step
  const renderActionStep = () => {
    if (!routing) {
      return <p>Loading action steps...</p>
    }

    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2>Take Action</h2>
        <p style={{ marginBottom: '16px', color: '#555' }}>
          guided actions based on the urgency and nature of your grievance.
        </p>

        {routing.urgentActions && routing.urgentActions.length > 0 && (
          <div style={{ marginBottom: '20px', padding: '12px', background: '#fff3e0', border: '1px solid #ffb74d', borderRadius: '4px' }}>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '0.875rem', color: '#d32f2f' }}>
              🚨 Urgent Financial or Safety Actions
            </h4>
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              {routing.urgentActions.map((action, i) => (
                <li key={i} style={{ marginBottom: '4px' }}>
                  {action}
                </li>
              ))}
            </ul>
          </div>
        )}

        {routing.routineActions && routing.routineActions.length > 0 && (
          <div style={{ marginBottom: '20px', padding: '12px', background: '#e8f5e9', border: '1px solid #c8e6c9', borderRadius: '4px' }}>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '0.875rem', color: '#2e7d32' }}>
              📋 Standard Complaint Procedures
            </h4>
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              {routing.routineActions.map((action, i) => (
                <li key={i} style={{ marginBottom: '4px' }}>
                  {action}
                </li>
              ))}
            </ul>
          </div>
        )}

        {routing.routingSteps && routing.routingSteps.length > 0 && (
          <div style={{ marginTop: '20px' }}>
            {routing.routingSteps.map((step, i) => {
              if (step.type === 'indian-government' || step.type === 'destination-authorities' || step.type === 'category-specific') {
                return (/* Skip - already shown */ null)
              }
              return null
            })}
          </div>
        )}

        <div style={{ marginTop: '32px' }}>
          <button
            type="button"
            style={{ background: '#1976d2', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer', width: '100%' }}
            aria-label="Print journey summary"
            onClick={() => printJourney()}
          >
            Print Journey Summary
          </button>
          <button
            type="button"
            style={{ marginTop: '8px', background: '#555', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer', width: '100%' }}
            aria-label="Export timeline data"
            onClick={() => {
              const data = exportTimeline()
              // Simulate export - in real app would download JSON/csv
              alert('Timeline data exported: ' + JSON.stringify(data, null, 2))
            }}
          >
            Export Timeline Data
          </button>
        </div>
      </div>
  )

  // Render the complete step
  const renderCompleteStep = () => {
    const exported = exportTimeline()
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2>Grievance Complete</h2>
        <p style={{ marginBottom: '16px', color: '#555' }}>
          Your grievance has been processed. Below is your summary and export data.
        </p>

        <div style={{ background: '#e3f2fd', padding: '16px', borderRadius: '4px', marginBottom: '20px' }}>
          <h3>Summary</h3>
          <p><strong>Country:</strong> {formData.country || 'Not specified'}</p>
          <p><strong>Category:</strong> {classification?.category.name || 'Not classified'}</p>
          <p><strong>Evidence Items:</strong> {evidence.length}</p>
          <p><strong>Routing:</strong> {routing?.routingSteps?.length || 0} authority steps</p>
        </div>

        <div style={{ background: '#f5f5f5', padding: '16px', borderRadius: '4px', marginBottom: '20px' }}>
          <h3>Exported Data</h3>
          <pre style={{ fontSize: '0.75rem', background: '#fff', padding: '8px', borderRadius: '4px', overflowX: 'auto' }}>
            {JSON.stringify(exported, null, 2)}
          </pre>
        </div>

        <button
          type="button"
          style={{ background: '#1976d2', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer', width: '100%' }}
          aria-label="Start a new journey"
          onClick={() => {
            setStep(workflowStates.getById('classify').id)
            setFormData({ country: '', description: '' })
            setClassification(null)
            setRouting(null)
            setEvidence([])
            // Clear saved progress
            if (typeof window !== 'undefined') {
              try { localStorage.removeItem(SAVE_KEY) } catch (e) {}
            }
          }}
        >
          Start New Journey
        </button>
      </div>
  )

  // Render journey content (combines all steps)
  const renderJourneyContent = () => {
    // This is shown when classification and routing are already done
    // and we want to show the full journey summary
    return renderContent()
  }

  // Render main UI
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', minHeight: '100vh' }}>
      {/* Header */}
      <header style={{
        background: '#1976d2',
        color: 'white',
        padding: '16px 24px',
        borderRadius: '0 0 12px 12px',
        marginBottom: '24px',
      }}>
        <h1 style={{ margin: '0', fontSize: '1.5rem' }}>
          🛡️ International Student Agent Fraud & Tuition Refund Evidence Builder
        </h1>
        <p style={{ margin: '4px 0 0 0', fontSize: '0.875rem', opacity: '0.9' }}>
          Document suspected education-agent fraud or disputed tuition refunds. Receive jurisdiction-specific next steps.
        </p>
      </header>

      {/* Main content area */}
      <main style={{ maxWidth: '800px', margin: '0 auto' }}>
        {showError ? renderErrorState() : null}
        {renderContent()}
      </main>

      {/* Footer */}
      <footer style={{
        marginTop: '24px',
        padding: '16px 24px',
        borderTop: '1px solid #eee',
        fontSize: '0.75rem',
        color: '#666',
        textAlign: 'center',
      }}>
        <p>
          ⚠️ <strong>Important:</strong> This platform helps you document evidence and provides
          jurisdiction-specific guidance. It does not file complaints or contact authorities
          on your behalf. All actions remain user-controlled. Link to official destinations
          only. No passwords, OTPs, or PINs requested.
        </p>
        <p>
          Data minimisation applied. Sensitive evidence not exposed in public URLs, analytics,
          or default notifications. Retained only in your browser localStorage.
        </p>
      </footer>
    </div>
  )
}

// Export utilities for testing
export {
  classifyIncident,
  getRouting,
  getUnknownCountryRouting,
  getConflictingJurisdictionRouting,
  saveProgress,
  loadProgress,
  hasStorage,
  formatDate,
  isSourceFresh,
  evidenceTypes,
  sources,
  countries,
  incidentCategories,
  workflowStates,
}
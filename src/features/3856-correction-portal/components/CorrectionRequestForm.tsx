// Civic Data Correction Request Form
// Feature #3856 | Level 3 Implementation
//
// Accessible, mobile-first form for submitting structured correction requests.
// Follows WCAG 2.1 AA guidelines, keyboard navigation, and screen-reader semantics.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3856

import {
  CorrectionRequestType,
  CorrectionSeverity,
  CorrectionStatus,
  type CorrectionRequest,
  type SourceProvenance,
  type VerificationStatus,
} from '../models'

// Helper: format a Date ISO string into a plain-language relative time
function formatDate(isoString: string): string {
  const date = new Date(isoString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    const diffHours = Math.floor((diffMs / (1000 * 60 * 60)) % 24)
    return `submitted ${diffHours}h ${diffMs < 0 ? 'from now' : `ago`}
  `
  }

  if (diffDays === 0) {
    return 'submitted today'
  }

  if (diffDays === 1) {
    return 'submitted yesterday'
  }

  if (diffDays < 7) {
    return `submitted ${diffDays}d ago`
  }

  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7)
    return `submitted ${weeks}w ago`
  }

  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30)
    return `submitted ${months}mo ago`
  }

  const years = Math.floor(diffDays / 365)
  return `submitted ${years}y ago`
}

/**
 * Validation error messages for the correction request form.
 * Clearly separates verified official facts from user-provided information.
 */
export type CorrectionFormErrors = {
  [key in keyof Pick<
    CorrectionRequest,
    'requestType' | 'severity' | 'description' | 'targetDatasetId' | 'targetField' | 'currentValue' | 'proposedValue'
  >]?: string
}

/**
 * Props for the CorrectionRequestForm component.
 */
export type CorrectionRequestFormProps = {
  /** Existing correction request to edit (optional; if omitted, creates a new request) */
  existingRequest?: CorrectionRequest
  /** Callback when a valid correction request is submitted */
  onSubmit: (request: CorrectionRequest) => void
  /** Callback for form state changes (e.g., field validation) */
  onError?: (errors: CorrectionFormErrors) => void
  /** Optional pre-loaded source provenance for the proposed source field */
  initialProvenance?: SourceProvenance
  /** Dataset ID this form is for */
  datasetId: string
  /** Available dataset titles for display/context */
  datasetTitle: string
}

/**
 * Render the correction request form as HTML/div structure.
 * Returns a structured component ready for React rendering.
 */
export function CorrectionRequestForm({
  existingRequest,
  onSubmit,
  onError,
  initialProvenance,
  datasetId,
  datasetTitle,
}: CorrectionRequestFormProps) {
  // Form state
  const [formState, setFormState] = React.useState<Record<string, string>>({
    requestType: '',
    severity: '',
    description: '',
    targetDatasetId: datasetId,
    targetField: '',
    currentValue: '',
    proposedValue: '',
    userContext: '',
  })

  const [provenanceState, setProvenanceState] = React.useState<{
    hasProvenance: boolean
    source: SourceProvenance | null
  }>({
    hasProvenance: !!initialProvenance,
    source: initialProvenance || null,
  })

  const [errors, setErrors] = React.useState<CorrectionFormErrors>({})

  // Handle input changes
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormState((prev) => ({ ...prev, [name]: value }))

    // Clear related errors when user types
    setErrors((prev) => {
      const newErrors = { ...prev }
      if (name === 'targetField' && prev.targetField) delete newErrors.targetField
      if (name === 'currentValue' && prev.currentValue) delete newErrors.currentValue
      if (name === 'proposedValue' && prev.proposedValue) delete newErrors.proposedValue
      return newErrors
    })
  }

  // Handle provenance selection
  const handleProvenanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    if (value === 'new') {
      // User wants to provide a new source
      setProvenanceState((prev) => ({
        ...prev,
        hasProvenance: true,
        source: null,
      }))
    } else if (value === 'existing') {
      setProvenanceState({
        hasProvenance: true,
        source: initialProvenance || null,
      })
    } else {
      setProvenanceState({
        hasProvenance: false,
        source: null,
      })
    }
  }

  // Form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validate the form
    const validated = validateForm(formState)
    setErrors(validated)

    if (Object.keys(validated).length > 0) {
      onError?.(validated)
      return
    }

    // Build the correction request
    const request: CorrectionRequest = {
      id: existingRequest?.id || `cr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      requestType: formState.requestType as CorrectionRequestType,
      severity: formState.severity as CorrectionSeverity,
      status: existingRequest ? existingRequest.status : 'submitted',
      description: formState.description,
      targetDatasetId: datasetId,
      targetField: formState.targetField || undefined,
      currentValue: formState.currentValue || undefined,
      proposedValue: formState.proposedValue || undefined,
      proposedSource: provenanceState.hasProvenance && provenanceState.source
        ? provenanceState.source
        : undefined,
      userContext: formState.userContext || undefined,
      submittedAt: new Date().toISOString(),
      metadata: {
        reviewCount: 0,
        userNotified: false,
        lastStatusChange: new Date().toISOString(),
      },
    }

    onSubmit(request)
  }

  // Helper: validate the form and return errors
  function validateForm(
    values: Record<string, string>
  ): CorrectionFormErrors {
    const errors: CorrectionFormErrors = {}

    // Validate requestType
    if (!values.requestType) {
      errors.requestType = 'Please select the type of correction request'
    }

    // Validate severity
    if (!values.severity) {
      errors.severity = 'Please select the severity level'
    }

    // Validate description
    if (!values.description || values.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters'
    }

    // Validate targetDatasetId
    if (!values.targetDatasetId) {
      errors.targetDatasetId = 'Please specify the dataset ID'
    }

    // Validate based on request type
    const requestType = values.requestType as CorrectionRequestType | undefined

    if (requestType === 'data-error' || requestType === 'metadata-error') {
      if (!values.targetField) {
        errors.targetField = 'Please specify the field being corrected'
      }
      if (!values.currentValue) {
        errors.currentValue = 'Please provide the current value'
      }
      if (!values.proposedValue) {
        errors.proposedValue = 'Please provide the proposed corrected value'
      }
    }

    if (requestType === 'licence-error') {
      if (!values.proposedValue) {
        errors.proposedValue = 'Please provide the new licence information'
      }
    }

    if (requestType === 'source-error') {
      if (!provenanceState.hasProvenance || !provenanceState.source) {
        errors.proposedValue = 'Please provide a source provenance for the correction'
      }
    }

    // Reject sensitive personal information in proposed value
    const proposedValue = values.proposedValue || ''
    const sensitivePatterns = [
      /\b\d{3}-\d{2}-\d{4}\b/, // SSN pattern
      /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/, // Card pattern
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, // Email pattern
      /\b\d{3}\b/, // Aadhaar-like pattern
    ]

    for (const pattern of sensitivePatterns) {
      if (pattern.test(proposedValue)) {
        errors.proposedValue = 'Proposed value contains sensitive personal information. Please remove Aadhaar, PAN, email, or phone numbers.'
        break
      }
    }

    return errors
  }

  return html`
    <div role="form" aria-labelledby="correction-form-title" className="max-w-2xl mx-auto p-4">
      <h2 id="correction-form-title" className="text-2xl font-bold mb-6">
        ${existingRequest
          ? 'Edit Correction Request'
          : `Submit Correction Request for ${datasetTitle}`}
      </h2>

      ${existingRequest
        ? html`<p className="text-sm text-muted-foreground mb-6">
            Request ID: ${existingRequest.id}. Status: ${formatDate(existingRequest.submittedAt)}
          </p>`
        : html`<p className="text-sm text-muted-foreground mb-6">
            Help us improve data quality by reporting errors, metadata issues, or licence problems.
          </p>}

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Request Type */}
        <div>
          <label htmlFor="request-type" className="block text-sm font-medium mb-2">
            Request Type
            <span className="text-red-500">*</span>
          </label>
          <select
            id="request-type"
            name="requestType"
            value={formState.requestType}
            onChange={handleChange}
            required
            aria-describedby="request-type-help"
            disabled={existingRequest ? true : false}
          >
            <option value="" disabled hidden>Select request type</option>
            <option value="data-error">Data error - incorrect data value</option>
            <option value="metadata-error">Metadata error - wrong description/info</option>
            <option value="licence-error">Licence error - incorrect licence terms</option>
            <option value="source-error">Source error - wrong/source data origin</option>
            <option value="version-dispute">Version dispute - change history issue</option>
            <option value="format-error">Format error - incorrect formatting</option>
            <option value="missing-data">Missing data - field is empty/null</option>
            <option value="other">Other</option>
          </select>
          <p id="request-type-help" className="text-xs text-muted-foreground mt-1">
            Choose the type of issue you're reporting.
          </p>
        </div>

        {/* Severity */}
        <div>
          <label htmlFor="severity" className="block text-sm font-medium mb-2">
            Severity
            <span className="text-red-500">*</span>
          </label>
          <select
            id="severity"
            name="severity"
            value={formState.severity}
            onChange={handleChange}
            required
            aria-describedby="severity-help"
          >
            <option value="" disabled hidden>Select severity</option>
            <option value="low">Low - minor inaccuracy</option>
            <option value="medium">Medium - affects understanding</option>
            <option value="high">High - significant error</option>
            <option value="critical">Critical - safety or legal impact</option>
          </select>
          <p id="severity-help" className="text-xs text-muted-foreground mt-1">
            How severely does this error impact the dataset usability?
          </p>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium mb-2">
            Describe the issue
            <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={formState.description}
            onChange={handleChange}
            required
            aria-describedby="description-help"
            placeholder="e.g. The listed helpline number is incorrect, the licence terms don't match, etc."
          ></textarea>
          <p id="description-help" className="text-xs text-muted-foreground mt-1">
            Provide a clear description of what is wrong and why it matters.
          </p>
        </div>

        {/* Target Dataset */}
        <input
          type="hidden"
          name="targetDatasetId"
          value={datasetId}
          disabled
        />

        {/* Target Field (shown for data/metadata errors) */}
        {['data-error', 'metadata-error'].includes(
          formState.requestType as CorrectionRequestType | undefined
        )
          ? html`
              <div>
                <label htmlFor="target-field" className="block text-sm font-medium mb-2">
                  Field being corrected
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="target-field"
                  name="targetField"
                  value={formState.targetField}
                  onChange={handleChange}
                  required
                  aria-describedby="target-field-help"
                  placeholder="e.g. helpline_number, licence_terms, source_url"
                />
                <p id="target-field-help" className="text-xs text-muted-foreground mt-1">
                  Which specific field or data point is affected?
                </p>
              </div>
            `
          : html`<div className="space-y-2">
              <label htmlFor="current-value" className="block text-sm font-medium mb-2">
                Current value in dataset
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="current-value"
                name="currentValue"
                value={formState.currentValue}
                onChange={handleChange}
                required
                aria-describedby="current-value-help"
                placeholder="e.g. 1800-123-4567"
              />
              <p id="current-value-help" className="text-xs text-muted-foreground mt-1">
                The existing value as it appears in the dataset.
              </p>
            </div>
            <div className="space-y-2">
              <label htmlFor="proposed-value" className="block text-sm font-medium mb-2">
                Proposed corrected value
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="proposed-value"
                name="proposedValue"
                value={formState.proposedValue}
                onChange={handleChange}
                required
                aria-describedby="proposed-value-help"
                placeholder="e.g. correct helpline number, updated licence terms"
              />
              <p id="proposed-value-help" className="text-xs text-muted-foreground mt-1">
                The corrected value you are requesting.
              </p>
              ${provenanceState.hasProvenance
                ? html`
                    <details disabled>
                      <summary className="text-xs cursor-default text-muted-foreground">
                        Provided source provenance
                      </summary>
                      <p className="text-xs text-muted-foreground mt-1">
                        Source: ${provenanceState.source?.issuingAuthority || 'Unknown'}
                        ${provenanceState.source?.sourceUrl
                          ? `<br/>URL: <a href="${provenanceState.source.sourceUrl}" target="_blank" rel="noopener noreferrer">View source</a>`
                          : ''}
                      </p>
                    </details>
                  `
                : html`
                    <div className="mt-3 p-3 bg-blue-50 rounded border border-blue-200">
                      <p className="text-xs font-medium text-blue-800">
                        No source provenance provided. The correction will be reviewed against official sources.
                      </p>
                    </div>
                  `}
            </div>}

        {/* User Context (optional)*/}
        {existingRequest
          ? html`<div>
              <label htmlFor="user-context" className="block text-sm font-medium mb-2">
                Additional context (optional)
              </label>
              <textarea
                id="user-context"
                name="userContext"
                rows={2}
                value={formState.userContext}
                onChange={handleChange}
                aria-describedby="user-context-help"
                placeholder="Any additional details about the issue, how you discovered it, etc."
              ></textarea>
              <p id="user-context-help" className="text-xs text-muted-foreground mt-1">
                This helps the custodian understand the situation better.
              </p>
            </div>`
          : html`<div className="mt-3">
              <p className="text-xs text-muted-foreground">
                You may add optional context to help with review.
              </p>
            </div>`}

        {/* Provenance/Source selector */}
        {['source-error'].includes(
          formState.requestType as CorrectionRequestType | undefined
        )
          ? html`
              <div>
                <label>
                  Source provenance
                  <span className="text-red-500">*</span>
                </label>
                <select
                  onChange={handleProvenanceChange}
                  aria-label="Select source provenance option"
                >
                  <option value="" disabled hidden>Select source option</option>
                  <option value="new">Provide a new source</option>
                  <option value="existing">Use existing dataset source</option>
                  <option value="none">No source (will be reviewed without provenance)</option>
                </select>
              </div>
            `
          : ''}

        {/* Submit button */}
        <button
          type="submit"
          disabled={existingRequest ? true : !Object.keys(errors).length > 0}
          className="w-full py-3 px-4 font-medium text-lg text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ${existingRequest
            ? 'Update Request'
            : 'Submit Correction Request'}
        </button>

        {!existingRequest && (
          <div className="mt-4 text-xs text-muted-foreground">
            <p>
              By submitting this request, you agree that:\n
              • Your information will be used solely for data quality improvement\n
              • Sensitive personal data (Aadhaar, PAN, phone, email) will be redacted\n
              • Custodian review may take up to 30 days\n
              • You can track the status of your request via the request ID
            </p>
          </div>
        )}
      </form>
    </div>
  `
}

/**
 * Empty state component for when no correction requests are found.
 */
export function CorrectionRequestEmptyState({
  datasetId,
  datasetTitle,
  onSubmitNewRequest,
}: {
  datasetId: string
  datasetTitle: string
  onSubmitNewRequest: () => void
}) {
  return html`
    <div className="text-center py-12 text-muted-foreground">
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="mx-auto mb-4"
      >
        <path d="M12 2v20M2 12h20M4.93 4.93l2.83 2.83a1 1 0 0 1 1.42 0l2.12-2.12a1 1 0 0 1 1.42 1.42L19.41 7.83a1 1 0 0 1-1.42 1.42l-2.12 2.12a1 1 0 0 1-1.42 0l-2.12-2.12a1 1 0 0 1 0-1.42z" />
        <circle cx="12" cy="12" r="10" />
      </svg>
      <h3>No correction requests found</h3>
      <p>
        There are currently no correction requests for <strong>${datasetTitle}</strong>.
      </p>
      ${datasetId
        ? html`
            <p className="mt-2">
              Submit a new request using the form below, or browse other datasets.
            </p>
          `
        : ''}
      <button
        onClick={onSubmitNewRequest}
        className="mt-4 inline-block py-2 px-4 font-medium text-blue-600 rounded hover:bg-blue-100"
      >
        Submit a new correction request
      </button>
    </div>
  `
}

/**
 * Version changelog component for displaying public version history.
 */
export function VersionChangelog({
  datasetId,
  datasetTitle,
  versions,
}: {
  datasetId: string
  datasetTitle: string
  versions: Array<{
    version: string
    createdAt: string
    createdBy: string
    changes: string
    dataSummary: string
    isCustodianApproved: boolean
    relatedCorrectionRequestId?: string
  }>
}) {
  const formatDate = (isoString: string): string => {
    const date = new Date(isoString)
    return new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  const createdByLabel = (by: string): string => {
    const mapping: Record<string, string> = {
      'dataset-owner': 'Dataset Owner',
      custodian: 'Custodian',
      system: 'System',
      'correction-request': 'Correction Request',
    }
    return mapping[by] || by
  }

  return html`
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-xl font-bold mb-6">
        ${datasetTitle} – Version History Changelog
      </h3>

      ${versions.length === 0
        ? html`
            <p className="text-muted-foreground">
              No version history available for this dataset yet.
            </p>
          `
        : html`
            <ol className="space-y-4" role="list">
              {versions.map((v, index) => html`
                <li className="border-t border-b last:border-b last:border-gray-200 pb-3 pt-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">
                        ${v.version} – ${formatDate(v.createdAt)}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        ${createdByLabel(v.createdBy)} • ${v.isCustodianApproved ? 'Custodian-approved' : 'Under review'}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      ${v.relatedCorrectionRequestId
                        ? `<span className="text-blue-600 hover:underline">
                            Related to correction request: ${v.relatedCorrectionRequestId}
                          </span>`
                        : ''}
                    </div>
                  </div>
                  <p className="mt-2 text-sm line-clamp-3">
                    ${v.changes}
                  </p>
                  <p className="mt-2 text-muted-foreground small">
                    Data summary: ${v.dataSummary}
                  </p>
                </li>
              `{/* */}
            </ol>
          `}

      ${versions.length === 0
        ? null
        : html`
            <div className="mt-6 pt-6 border-t">
              <p className="text-xs text-muted-foreground">
                Total versions: ${versions.length}. Use the version comparison tool to
                see differences between specific versions.
              </p>
            </div>
          `}
    </div>
  `
}

/**
 * Version comparison component.
 */
export function VersionComparator({
  datasetId,
  versionA,
  versionB,
  onCompare,
}: {
  datasetId: string
  versionA: string
  versionB: string
  onCompare: (comparison: {
    versionA: DatasetVersion
    versionB: DatasetVersion
    changes: string
    dataSummary: string
  }) => void
}) {
  const { versionA: vA, versionB: vB, changes, dataSummary } =
    VersionComparatorService.compareVersions(datasetId, versionA, versionB)

  return html`
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-xl font-bold mb-6">
        Compare ${versionA} vs ${versionB}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="font-medium">${versionA}</h4>
          <p className="text-sm text-muted-foreground">
            Created: ${new Date(vA.createdAt).toLocaleDateString()}
            <br/>
            By: ${vA.createdBy}
            <br/>
            Changes: ${vA.changes}
          </p>
          <p className="mt-2 text-muted-foreground small">
            Data: ${vA.dataSummary}
          </p>
        </div>

        <div>
          <h4 className="font-medium">${versionB}</h4>
          <p className="text-sm text-muted-foreground">
            Created: ${new Date(vB.createdAt).toLocaleDateString()}
            <br/>
            By: ${vB.createdBy}
            <br/>
            Changes: ${vB.changes}
          </p>
          <p className="mt-2 text-muted-foreground small">
            Data: ${vB.dataSummary}
          </p>
        </div>
      </div>

      <div className="mt-6 p-4 bg-gray-50 rounded">
        <h4 className="font-medium mb-3">Changes Summary</h4>
        <p className="text-sm line-clamp-3">${changes}</p>
        <p className="mt-2 text-muted-foreground small">${dataSummary}</p>
      </div>

      <button
        onClick={() => onCompare({ versionA: vA, versionB: vB, changes, dataSummary })}
        className="mt-4 w-full py-2 px-4 font-medium text-blue-600 rounded hover:bg-blue-100"
      >
        Show detailed comparison
      </button>
    </div>
  `
}

/* Service helper for version comparison (kept separate from component) */
const VersionComparatorService = {
  compareVersions,
}

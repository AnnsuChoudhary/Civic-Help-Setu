//
// Service Standard Picker Component
// Feature #3855 | Level 3 Implementation
// Allows users to select a service standard to analyze
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3855
//

import type { ServiceStandard } from '../models'
import type { LocaleStrings } from '../models'

import { getAllServiceStandards, getLocaleStrings } from '../services'

import { useState, useEffect } from 'react'

const defaultLocale: LocaleStrings = getLocaleStrings()

/**
 * Props for the ServiceStandardPicker component.
 */
export type ServiceStandardPickerProps = {
  /** Selected service standard ID */
  selectedStandardId?: string
  /** OnSelect callback when a standard is selected */
  onSelect: (standardId: string) => void
  /** Whether the picker is disabled */
  disabled?: boolean
}

/**
 * Renders a picker for selecting a service standard.
 *
 * @param props The component props
 * @returns JSX element
 */
function ServiceStandardPicker({
  selectedStandardId,
  onSelect,
  disabled = false,
}: ServiceStandardPickerProps) {
  const [standards, setStandards] = useState<Array<ServiceStandard>>([])
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    setStandards(getAllServiceStandards())
    setLoading(false)
  }, [])

  if (loading) {
    return (
      <div className="spinner-container">
        <svg
          className="spinner"
          viewBox="0 0 24 24"
          aria-label="Loading standards"
          focusable="false"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="1s"
              from="0 12 12"
              to="360 12 12"
              repeatCount="indefinite"
            />
          </circle>
          <path
            d="M12 2a10 10 0 1 0 0 20A10.011 10.011 0 0 0 12 2z"
          />
        </svg>
        <span>{defaultLocale.emptyStateNoData}</span>
      </div>
    )
  }

  return (
    <div className="service-standard-picker">
      <label className="picker-label" htmlFor="standard-select">
        {defaultLocale.promisedResolution}:
      </label>
      <select
        id="standard-select"
        value={selectedStandardId || ''}
        onChange={(e) => onSelect(e.target.value || undefined)}
        disabled={disabled}
        aria-label="{defaultLocale.promisedResolution} selection"
      >
        <option value="" disabled>{defaultLocale.emptyStateNoData}</option>
        {standards.map((standard) => (
          <option
            key={standard.id}
            value={standard.id}
            selected={selectedStandardId === standard.id}
          >
            {standard.serviceId}: {standard.promisedResolutionHours}h promised
            {standard.verificationStatus !== 'verified' && (
              <span title="Not verified" className="status-badge unverified">
                {standard.verificationStatus}
              </span>
            )}
          </option>
        ))}
      </select>
    </div>
  )
}

export { ServiceStandardPicker, ServiceStandardPickerProps }
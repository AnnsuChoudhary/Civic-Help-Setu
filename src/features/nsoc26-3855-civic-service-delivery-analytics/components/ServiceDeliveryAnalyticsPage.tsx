//
// Service Delivery Analytics Page
// Feature #3855 | Level 3 Implementation
// Main page for civic service delivery promise and actual resolution time analytics
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3855
//

import React, { useState, useEffect } from 'react'

import type {
  ServiceStandard,
  ComparisonResult,
  AnalyticsSummary,
  LocaleStrings,
} from '../models'

import type { LocaleStrings as LocaleStringsType } from '../models'

import {
  getAllServiceStandards,
  computeResolutionRecord,
  getComparisonResult,
  getAnalyticsSummary,
  getSampleThresholdConfig,
  defaultLocale,
} from '../services'

import {
  ServiceStandardPicker,
  ComparisonView,
  EmptyStateNoData,
  EmptyStateBelowThreshold,
  EmptyStateNoMilestones,
  ErrorStateFailed,
  WarningStateBias,
  LoadingState,
} from './'

import { getLocaleStrings } from '../services'

const defaultLocale: LocaleStrings = getLocaleStrings()

/**
 * Props for the ServiceDeliveryAnalyticsPage component.
 */
export type ServiceDeliveryAnalyticsPageProps = {
  /** Optional initial standard ID to display */
  initialStandardId?: string
  /** Whether the page is in read-only mode */
  readOnly?: boolean
}

/**
 * Main page component for service delivery promise and actual resolution time analytics.
 *
 * @param props The component props
 * @returns JSX element
 */
function ServiceDeliveryAnalyticsPage({
  initialStandardId,
  readOnly = false,
}: ServiceDeliveryAnalyticsPageProps) {
  const [selectedStandardId, setSelectedStandardId] = useState<string | undefined>(
    initialStandardId
  )
  const [standards, setStandards] = useState<Array<ServiceStandard>>([])
  const [comparison, setComparison] = useState<ComparisonResult | null>(null)
  const [record, setRecord] = useState<ResolutionRecord | undefined>(undefined)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [showBiasWarnings, setShowBiasWarnings] = useState<boolean>(false)
  const [selectedStandard, setSelectedStandard] = useState<ServiceStandard | undefined>(undefined)

  // Load standards on mount
  useEffect(() => {
    setStandards(getAllServiceStandards())
    setLoading(false)

    // If an initial standard was provided, select it
    if (initialStandardId) {
      const standard = standards.find((s) => s.id === initialStandardId)
      if (standard) {
        setSelectedStandardId(initialStandardId)
        setSelectedStandard(standard)
      }
    }
  }, [initialStandardId])

  // Compute comparison when standard changes
  useEffect(() => {
    if (!selectedStandardId) {
      setComparison(null)
      setRecord(undefined)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const rec = computeResolutionRecord(selectedStandardId)
      setRecord(rec)

      if (rec) {
        const comp = getComparisonResult(selectedStandardId)
        setComparison(comp)
      } else {
        setComparison(null)
      }
    } catch (e) {
      setError((e as Error).message || 'Unknown error')
      setComparison(null)
    } finally {
      setLoading(false)
    }
  }, [selectedStandardId])

  // Handle standard selection
  const handleStandardSelect = (standardId: string | undefined) => {
    setSelectedStandardId(standardId)
    setSelectedStandard(standards.find((s) => s.id === standardId))
  }

  // Get the currently selected standard
  const currentStandard = standards.find((s) => s.id === selectedStandardId)

  // Get bias warnings from comparison
  const biasWarnings = comparison
    ? comparison.summary.biasWarnings.map((w) => ({ type: w.type, description: w.description }))
    : []

  // Get minimum sample size config for the standard's service type and priority
  const thresholdConfig = currentStandard
    ? getSampleThresholdConfig(
        currentStandard.serviceId.split('-')[0] as any,
        'medium' // default priority
      )
    : undefined

  // Determine which empty/error state to show
  const shouldShowBiasWarnings = biasWarnings.length > 0 && !readOnly

  if (loading) {
    return LoadingState()
  }

  if (error) {
    return ErrorStateFailed(error, () => {
      // Reload on retry
      setStandards(getAllServiceStandards())
      setError(null)
    })
  }

  if (!selectedStandardId) {
    // No standard selected - show picker
    return (
      <div className="analytics-page">
        <h1>{defaultLocale.promisedResolution} and Actual Resolution Time Analytics</h1>
        <p>
          Select a service standard above to compare published resolution promises
          against anonymised user-reported actual resolution times.
        </p>
        <ServiceStandardPicker
          selectedStandardId={selectedStandardId}
          onSelect={handleStandardSelect}
          disabled={false}
        />
      </div>
    )
  }

  if (!currentStandard) {
    return EmptyStateNoData()
  }

  // Check if below threshold
  const meetsThreshold = record?.hasSufficientSampleSize || false

  if (!meetsThreshold && record) {
    return (
      <div className="analytics-page">
        <EmptyStateBelowThreshold
          minimumSampleSize={currentStandard.minimumSampleSize}
          currentSampleSize={record.milestoneCount}
        />
        {selectedStandardId && (
          <ComparisonView
            standardId={selectedStandardId}
            onResultChange={(result) => setComparison(result)}
          />
        )}
      </div>
    )
  }

  // Render the comparison view
  return (
    <div className="analytics-page">
      <ServiceStandardPicker
        selectedStandardId={selectedStandardId}
        onSelect={handleStandardSelect}
        disabled={readOnly}
      />

      <ComparisonView
        standardId={selectedStandardId}
        locale={defaultLocale}
        onResultChange={(result) => {
          setComparison(result)
          setShowBiasWarnings(result.summary.biasWarnings.length > 0)
        }}
      />

      {shouldShowBiasWarnings && (
        <WarningStateBias
          biases={biasWarnings}
          retryCallback={() => {
            // Refresh the comparison
            if (selectedStandardId) {
              const rec = computeResolutionRecord(selectedStandardId)
              if (rec) {
                const comp = getComparisonResult(selectedStandardId)
                setComparison(comp)
              }
            }
          }}
        />
      )}

      {/* Footer with methodology info */}
      <footer className="analytics-footer">
        <p>
          Methodology: Comparison of published service standard resolution promises against
          anonymised user-reported resolution milestones. Sample size thresholds applied.
          Bias warnings indicated where applicable. Last verified: {currentStandard.lastReviewed}.
        </p>
      </footer>
    </div>
  )
}

/**
 * Exports the main component and types.
 */
export { ServiceDeliveryAnalyticsPage, ServiceDeliveryAnalyticsPageProps }

export default ServiceDeliveryAnalyticsPage
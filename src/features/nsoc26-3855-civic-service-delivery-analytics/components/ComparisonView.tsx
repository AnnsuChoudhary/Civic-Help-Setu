//
// Comparison View Component
// Feature #3855 | Level 3 Implementation
// Shows comparison between promised resolution time and actual user milestones
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3855
//

import type { ComparisonResult, AnalyticsSummary, ResolutionStatus, ResolutionPriority } from '../models'
import type { LocaleStrings } from '../models'

import { getLocaleStrings, computeResolutionRecord, getAnalyticsSummary } from '../services'

import { AnalyticsOverviewCard } from './AnalyticsOverviewCard'

const defaultLocale: LocaleStrings = getLocaleStrings()

/**
 * Props for the ComparisonView component.
 */
export type ComparisonViewProps = {
  /** The service standard ID to compare */
  standardId: string
  /** Optional locale strings for localization */
  locale?: Partial<LocaleStrings>
  /** Optional onResultChange callback */
  onResultChange?: (result: ComparisonResult) => void
}

/**
 * Renders a comparison view between service standard and actual user milestones.
 *
 * @param props The component props
 * @returns JSX element
 */
function ComparisonView({
  standardId,
  locale = defaultLocale,
  onResultChange,
}: ComparisonViewProps) {
  // Compute the resolution record and comparison result
  const record = computeResolutionRecord(standardId)
  const comparison = record ? getComparisonResult(standardId) : null

  if (!record && !comparison) {
    return EmptyStateNoData()
  }

  if (record && !record.hasSufficientSampleSize) {
    return BelowThresholdEmptyState()
  }

  const {
    standard,
    summary,
    meetsStandard,
    gapHours,
    confidenceLevel,
    methodologyNote,
  } = comparison!

  // Determine meeting status label
  const meetsLabel = meetsStandard
    ? defaultLocale.metPromised
    : defaultLocale.notMetPromised

  const gapDisplay = gapHours >= 0
    ? `+${gapHours.toFixed(1)}h over promise`
    : `${gapHours.toFixed(1)}h under promise`

  // Confidence level badge
  const confidenceBadge = confidenceLevel === 'high'
    ? 'confidence-high'
    : confidenceLevel === 'medium'
      ? 'confidence-medium'
      : 'confidence-low'

  // Bias warnings display
  const biasWarnings = summary.biasWarnings.map((w) => (
    <div key={w.type} className="bias-warning-summary">
      <span className="bias-icon small-bias-icon">⚠️</span>
      <span className="bias-summary-text">{w.description}</span>
    </div>
  ))

  return (
    <div className="comparison-view">
      {/* Header section */}
      <div className="comparison-header">
        <h2 className="comparison-title">{standard.serviceId}</h2>
        <div className="comparison-met-status">
          <span className={`meets-status ${meetsStandard ? 'meets' : 'does-not-meet'}`}>
            {meetsLabel}
          </span>
        </div>
      </div>

      {/* Methodology and gap info */}
      <div className="comparison-methodology">
        <p className="methodology-note">{methodologyNote}</p>
        {gapHours !== 0 && (
          <div className="gap-indicator">
            <span className="gap-label">Gap:</span>
            <span className="gap-value">{gapDisplay}</span>
          </div>
        )}
        <div className="confidence-badge {confidenceBadge}">
          {confidenceLevel.toUpperCase()}
        </div>
      </div>

      {/* Summary card */}
      <AnalyticsOverviewCard
        summary={summary}
        onClick={() => onResultChange?.(comparison)}
        disabled={false}
      />

      {/* Bias warnings panel */}
      {biasWarnings.length > 0 && (
        <div className="bias-warnings-panel">
          <h4>{defaultLocale.warningStateBias}</h4>
          <div className="bias-warnings-list">
            {biasWarnings.map((warning) => (
              <div key={warning.type} className="bias-warning-item">
                <span className="bias-warning-icon">⚠️</span>
                <span className="bias-warning-text">{warning.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Milestone detail section */}
      <div className="milestone-details">
        <h4>{defaultLocale.metPromised}</h4>
        <p>
          {summary.metPromisedCount} of {summary.sampleSize} anonymised user milestones
          met the promised resolution time of {summary.promisedResolutionHours}h.
        </p>
      </div>

      {/* Status distribution mini-chart */}
      <div className="status-distribution">
        <p>Resolution Status Distribution:</p>
        <div className="status-bars">
          {['resolved', 'overdue', 'pending', 'in-progress', 'escalated', 'closed-without-resolution'].map(
            (status) => {
              const count = summary.statusDistribution[status as keyof Record<ResolutionStatus, number>] || 0
              const percentage = summary.sampleSize > 0 ? Math.round((count / summary.sampleSize) * 100) : 0
              return (
                <div key={status} className="status-bar">
                  <span className="status-label">{status}</span>
                  <div className="status-bar-fill" style={{ width: `${percentage}%` }} />
                  <span className="status-percentage">{percentage}%</span>
                </div>
              )
            }
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Empty state when no data is available for the given standard ID.
 *
 * @returns JSX element
 */
function EmptyStateNoData(): JSX.Element {
  return (
    <div className="empty-state">
      <svg className="empty-state-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 6L8.59 7.59 17.17 16.05 18.5 14.72 11 21l-7-5 5-7-7 5z" />
      </svg>
      <h3>{defaultLocale.emptyStateNoData}</h3>
      <p>No resolution analytics data available for this service standard.</p>
      <p>This may be because:</p>
      <ul>
        <li>No service standard has been published for this service</li>
        <li>No user milestones have been reported yet</li>
        <li>The service standard ID is incorrect</li>
      </ul>
    </div>
  )
}

/**
 * Empty state when sample size is below threshold.
 *
 * @returns JSX element
 */
function BelowThresholdEmptyState(): JSX.Element {
  return (
    <div className="empty-state below-threshold">
      <svg className="empty-state-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 6L8.59 7.59 17.17 16.05 18.5 14.72 11 21l-7-5 5-7-7 5z" />
      </svg>
      <h3>{defaultLocale.emptyStateBelowThreshold}</h3>
      <p>
        Insufficient data for analysis. The sample size is below the minimum threshold
        of {minimumSampleSize}+ records for reliable analytics.
      </p>
      <p>
        Bias warning: Small sample size may not be representative of actual resolution performance.
      </p>
    </div>
  )
}

/**
 * Renders the ComparisonView component.
 *
 * @param props The component props
 * @returns JSX element
 */
export function useComparisonView(
  standardId: string
): {
  comparison: ComparisonResult | null
  record: ResolutionRecord | undefined
  loading: boolean
  error: string | null
} {
  const [comparison, setComparison] = React.useState<ComparisonResult | null>(null)
  const [record, setRecord] = React.useState<ResolutionRecord | undefined>(undefined)
  const [loading, setLoading] = React.useState<boolean>(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    try {
      const rec = computeResolutionRecord(standardId)
      setRecord(rec)

      if (rec) {
        const comp = getComparisonResult(standardId)
        setComparison(comp)
      }
    } catch (e) {
      setError((e as Error).message || 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [standardId])

  return { comparison, record, loading, error }
}

export { ComparisonView, ComparisonViewProps }
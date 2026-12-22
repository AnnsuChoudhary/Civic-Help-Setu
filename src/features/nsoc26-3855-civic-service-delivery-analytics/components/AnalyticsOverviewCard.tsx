//
// Analytics Overview Card Component
// Feature #3855 | Level 3 Implementation
// Displays high-level resolution analytics in a card format
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3855
//

import type { AnalyticsSummary, ResolutionStatus, ResolutionPriority, ServiceType } from '../models'
import type { LocaleStrings } from '../models'

import { getLocaleStrings } from '../services'

const defaultLocale: LocaleStrings = getLocaleStrings()

/**
 * Props for the AnalyticsOverviewCard component.
 */
export type AnalyticsOverviewCardProps = {
  /** The analytics summary data */
  summary: AnalyticsSummary
  /** Optional locale strings for localization */
  locale?: Partial<LocaleStrings>
  /** Optional onClick handler for the card */
  onClick?: () => void
  /** Whether the card is disabled (read-only) */
  disabled?: boolean
}

/**
 * Renders an analytics overview card showing key resolution metrics.
 *
 * @param props The component props
 * @returns JSX element
 */
function AnalyticsOverviewCard({
  summary,
  locale = defaultLocale,
  onClick,
  disabled = false,
}: AnalyticsOverviewCardProps) {
  const {
    promisedResolutionHours,
    averageActualResolutionHours,
    medianActualResolutionHours,
    sampleSize,
    minimumSampleSize,
    meetsSampleSizeThreshold,
    biasWarnings,
    statusDistribution,
  } = summary

  const metPromisedLabel = sampleSize > 0
    ? `${metPromisedCount}/${sampleSize} (${Math.round(metPromisedPercentage)}%)`
    : '0/0 (0%)'

  // Determine badge class based on status
  const sampleSizeBadge = meetsSampleSizeThreshold
    ? 'threshold-met'
    : 'threshold-below'

  // Calculate met promised percentage from status distribution
  const total = Object.values(statusDistribution).reduce(
    (sum, count) => sum + count, 0
  )
  const metPromisedCount = (statusDistribution['resolved'] || 0)
  const metPromisedPercentage = total > 0 ? Math.round((metPromisedCount / total) * 100) : 0

  // Format hours display
  const promisedHoursDisplay = `${promisedResolutionHours}h`
  const averageHoursDisplay = `${averageActualResolutionHours.toFixed(1)}h`
  const medianHoursDisplay = `${medianActualResolutionHours.toFixed(1)}h`

  // Bias warnings display
  const biasWarningElements = biasWarnings.map(
    (warning) => (
      <div key={warning.type} className="bias-warning">
        <span className="bias-icon">⚠️</span>
        <span className="bias-text">{warning.description}</span>
      </div>
    )
  )

  return (
    <div
      className={`analytics-card ${sampleSizeBadge} ${disabled ? 'disabled' : ''}`}
      onClick={onClick && !disabled ? onClick : undefined}
      aria-label={`Resolution analytics for ${summary.serviceName}: promised ${promisedHoursDisplay}, actual average ${averageHoursDisplay}, median ${medianHoursDisplay}, sample size ${sampleSize}`}
      role="button"
      tabIndex={disabled ? -1 : 0}
    >
      <div className="card-header">
        <h3 className="card-title">{summary.serviceName}</h3>
        <span className="card-status">{metPromisedLabel}</span>
      </div>

      <div className="card-body">
        <div className="metric-row">
          <span className="metric-label">{defaultLocale.promisedResolution}</span>
          <span className="metric-value">{promisedHoursDisplay}</span>
        </div>

        <div className="metric-row">
          <span className="metric-label">{defaultLocale.actualResolution} (average)</span>
          <span className="metric-value">{averageHoursDisplay}</span>
        </div>

        <div className="metric-row">
          <span className="metric-label">Median</span>
          <span className="metric-value">{medianHoursDisplay}</span>
        </div>

        <div className="metric-row">
          <span className="metric-label">{defaultLocale.sampleSize}</span>
          <span className="metric-value">{sampleSize} / {minimumSampleSize}</span>
        </div>
      </div>

      <div className="card-footer">
        <div className="bias-warnings">
          {biasWarningElements.length > 0 ? (
            <span className="bias-label">{defaultLocale.warningStateBias}</span>
          ) : (
            <span className="no-bias">✓ No bias warnings</span>
          )}
          {biasWarningElements.length > 0 && (
            <small className="bias-details">
              {biasWarningElements.map(
                (warning) => warning.children
              )}
            </small>
          )}
        </div>

        {onClick && !disabled && (
          <a href="#details" className="view-details-link">
            {defaultLocale.metPromised}
          </a>
        )}
      </div>
    </div>
  )
}

export { AnalyticsOverviewCard, AnalyticsOverviewCardProps }
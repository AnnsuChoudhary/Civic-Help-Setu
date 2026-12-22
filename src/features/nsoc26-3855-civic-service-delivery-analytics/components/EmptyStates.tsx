//
// Empty and Error State Components
// Feature #3855 | Level 3 Implementation
// Provides accessible empty and error states for the analytics workflow
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3855
//

import type { LocaleStrings } from '../models'

import { getLocaleStrings } from '../services'

const defaultLocale: LocaleStrings = getLocaleStrings()

/**
 * Empty state: No data available.
 */
export function EmptyStateNoData(): JSX.Element {
  return (
    <div className="civic-empty-state" role="status" aria-live="polite">
      <svg
        className="civic-empty-state-icon"
        viewBox="0 0 24 24"
        aria-label={defaultLocale.emptyStateNoData}
        focusable="false"
      >
        <path
          d="M10 6L8.59 7.59 17.17 16.05 18.5 14.72 11 21l-7-5 5-7-7 5z"
        />
      </svg>
      <h2>{defaultLocale.emptyStateNoData}</h2>
      <p>{defaultLocale.emptyStateNoData}</p>
    </div>
  )
}

/**
 * Empty state: Below sample size threshold.
 */
export function EmptyStateBelowThreshold(
  minimumSampleSize: number,
  currentSampleSize: number
): JSX.Element {
  return (
    <div className="civic-empty-state civic-empty-state--below-threshold" role="status" aria-live="polite">
      <svg
        className="civic-empty-state-icon"
        viewBox="0 0 24 24"
        aria-label={defaultLocale.emptyStateBelowThreshold}
        focusable="false"
      >
        <path
          d="M10 6L8.59 7.59 17.17 16.05 18.5 14.72 11 21l-7-5 5-7-7 5z"
        />
      </svg>
      <h2>{defaultLocale.emptyStateBelowThreshold}</h2>
      <p>
        {defaultLocale.emptyStateBelowThreshold} Minimum required: {minimumSampleSize}+,
        Current: {currentSampleSize}.
      </p>
      <p>
        {defaultLocale.biasWarningSmallSample}
      </p>
    </div>
  )
}

/**
 * Empty state: No milestones reported yet.
 */
export function EmptyStateNoMilestones(): JSX.Element {
  return (
    <div className="civic-empty-state" role="status" aria-live="polite">
      <svg
        className="civic-empty-state-icon"
        viewBox="0 0 24 24"
        aria-label={defaultLocale.emptyStateNoData}
        focusable="false"
      >
        <path
          d="M10 6L8.59 7.59 17.17 16.05 18.5 14.72 11 21l-7-5 5-7-7 5z"
        />
      </svg>
      <h2>{defaultLocale.emptyStateNoData}</h2>
      <p>
        No resolution milestones have been reported yet for this service.
      </p>
      <p>
        Users can report their resolution experience to help improve analytics.
      </p>
    </div>
  )
}

/**
 * Error state: Failed to load data.
 */
export function ErrorStateFailed(
  errorMessage: string = defaultLocale.errorStateFailed,
  retryCallback?: () => void
): JSX.Element {
  return (
    <div className="civic-error-state" role="alert" aria-live="assertive">
      <svg
        className="civic-error-state-icon"
        viewBox="0 0 24 24"
        aria-label={defaultLocale.errorStateFailed}
        focusable="false"
      >
        <path
          d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L9.09 8.26L12 2z"
        />
      </svg>
      <h2>{defaultLocale.errorStateFailed}</h2>
      <p>{errorMessage}</p>
      {retryCallback && (
        <button
          className="retry-button"
          onClick={retryCallback}
          aria-label="Retry loading resolution analytics"
        >
          Retry
        </button>
      )}
    </div>
  )
}

/**
 * Warning state: Bias warning detected.
 */
export function WarningStateBias(
  warnings: Array<{ type: string; description: string }>,
  retryCallback?: () => void
): JSX.Element {
  const firstWarning = warnings[0]

  return (
    <div className="civic-warning-state" role="status" aria-live="polite">
      <svg
        className="civic-warning-state-icon"
        viewBox="0 0 24 24"
        aria-label={defaultLocale.warningStateBias}
        focusable="false"
      >
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 13.59l-4.5 1.4v4.6l4.5 1.39v-6.01zM12 5.5l3.78 4.38L2 12v6l8 1.75L12 21v-5.75l-3.86-4.42L12 5.5z" />
      </svg>
      <h2>{defaultLocale.warningStateBias}</h2>
      <p>{firstWarning?.description || defaultLocale.warningStateBias}</p>
      <details>
        <summary>View all bias warnings</summary>
        <ul>
          {warnings.map((warning) => (
            <li key={warning.type}>
              {warning.description}
            </li>
          ))}
        </ul>
      </details>
      {retryCallback && (
        <button
          className="retry-button"
          onClick={retryCallback}
          aria-label="Refresh resolution analytics"
        >
          Refresh
        </button>
      )}
    </div>
  )
}

/**
 * Progress state: Loading data.
 */
export function LoadingState(): JSX.Element {
  return (
    <div className="civic-loading-state" role="status" aria-live="polite">
      <svg
        className="civic-loading-state-icon"
        viewBox="0 0 24 24"
        aria-label="Loading"
        focusable="false"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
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
          <path
            d="M12 2a10 10 0 1 0 0 20A10.011 10.011 0 0 0 12 2z"
          />
        </circle>
      </svg>
      <span>{defaultLocale.emptyStateNoData}</span>
    </div>
  )
}
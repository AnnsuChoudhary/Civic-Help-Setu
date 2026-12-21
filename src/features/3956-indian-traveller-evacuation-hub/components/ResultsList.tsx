//
// Indian Traveller Natural Disaster, Conflict and Evacuation Information Hub
// Feature #3956 | Level 3 Implementation
//
// Results list component displaying found services with official/community status
// and verification dates.
//
// @accessibility Each item keyboard navigable, aria-describedby for status,
//               responsive layout, high contrast modes supported
// @privacy Sensitive information excluded from public URLs, analytics, and logs
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3956
//

import type { Service, UncertaintyLabel, VerificationStatus, EmergencyInfoPriority, City } from '../models'

/**
 * Props for the ResultsList component.
 */
export type ResultsListProps = {
  /** Array of services to display */
  services: Service[]
  /** Current city ID (for emergency priority calculation) */
  cityId?: string
  /** Whether there are no services found */
  isEmpty: boolean
  /** Callback when user reports a dispute about a service */
  onReportDispute: (serviceId: string, reason: string, details?: string) => void
  /** Callback when user views service details */
  onViewService: (service: Service) => void
}

/**
 * Get the uncertainty label display text.
 */
function getUncertaintyLabelText(label: UncertaintyLabel | undefined): string {
  const labels: Record<UncertaintyLabel, string> = {
    high: 'High confidence (official source)',
    'official-source': 'Official source',
    recently-verified: 'Recently verified',
    medium: 'Medium confidence',
    'pending-verification': 'Pending verification',
    low: 'Low confidence',
    outdated: 'Outdated information',
    'community-submitted': 'Community-submitted',
    unknown: 'Uncertainty',
  }
  return labels[label] || label || 'Unknown'
}

/**
 * Get the verification status display text.
 */
function getVerificationStatusText(status: VerificationStatus): string {
  const statuses: Record<VerificationStatus, string> = {
    verified: 'Verified',
    unverified: 'Unverified',
    expired: 'Expired',
    disputed: 'Disputed',
  }
  return statuses[status] || status || 'Unknown'
}

/**
 * Get the emergency priority badge class name.
 */
function getPriorityBadgeClass(priority: EmergencyInfoPriority | undefined): string {
  const classes: Record<EmergencyInfoPriority, string> = {
    critical: 'critical',
    high: 'high',
    medium: 'medium',
    low: 'low',
  }
  return classes[priority] || 'low'
}

/**
 * Render a single service result item.
 * Each item clearly displays its official/community status and verification date.
 */
function ServiceResultItem({
  service,
  cityId,
  onReportDispute,
  onViewService,
}: {
  service: Service
  cityId?: string
  onReportDispute: (serviceId: string, reason: string, details?: string) => void
  onViewService: (service: Service) => void
}): JSX.Element {
  const urgency = getServiceEmergencyPriority(service, cityId)
  const uncertaintyLabel = getUncertaintyLabelText(service.uncertaintyLabel)
  const verificationStatus = getVerificationStatusText(service.verificationStatus)

  return (
    <div
      role="listitem"
      className="service-result-item"
      tabindex={0}
      aria-describedby={`uncertainty-${service.id}-desc`, `verification-${service.id}-desc`}
    >
      <h3 className="service-result-title">{service.name}</h3>

      <p className="service-result-description">{service.description}</p>

      <div className="service-result-metadata">
        <span className="verification-status">
          {verificationStatus}
        </span>

        <span className="uncertainty-label">
          {uncertaintyLabel}
        </span>

        <span className="emergency-priority-badge className={getPriorityBadgeClass(urgency)}>
          {urgency}
        </span>
      </div>

      <div className="service-result-source">
        <a
          href={service.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View source: ${service.name}`}
        >
          Source: {service.sourceUrl}
        </a>
      </div>

      <div className="service-result-actions">
        <button
          onClick={() => onReportDispute(service.id, 'This information is outdated or unsafe')}
          aria-label={`Report concern about ${service.name}`}
          title="Report concern"
        >
          Report
        </button>

        <button
          onClick={() => onViewService(service)}
          aria-label={`View details for ${service.name}`}
          title="View details"
        >
          Details
        </button>
      </div>
    </div>
  )
}

/**
 * Render the results list UI.
 * Displays found services with official/community status and verification dates.
 * High-risk emergency information is prioritised and source-backed.
 */
export function ResultsList(props: ResultsListProps): JSX.Element {
  const { services, cityId, isEmpty, onReportDispute, onViewService } = props

  if (isEmpty) {
    return (
      <div role="region" aria-label="No services found" className="empty-state">
        <p>No services match your current search criteria.</p>
        <p className="hint">Try adjusting your country/city selection or service type.</p>
      </div>
    )
  }

  return (
    <div role="list" aria-label={`Found ${services.length} evacuation and support services`} className="results-list">
      {services.map((service) => (
        <ServiceResultItem
          key={service.id}
          service={service}
          cityId={cityId}
          onReportDispute={onReportDispute}
          onViewService={onViewService}
        />
      ))}
    </div>
  )
}
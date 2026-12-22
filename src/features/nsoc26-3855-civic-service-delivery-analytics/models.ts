//
// Civic Service Delivery Promise and Actual Resolution Time Analytics
// Feature #3855 | Level 3 Implementation
//
// Defines data models, APIs and reusable UI components for the workflow
// comparing published service standards versus anonymised user milestones,
// with sample-size thresholds, bias warnings and transparent methodology.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3855
//

/**
 * ResolutionStatus enum for tracking the resolution state of a service request.
 */
export type ResolutionStatus =
  | 'pending'       // Awaiting initial response
  | 'in-progress'   // Active resolution process
  | 'resolved'      // Issue fully resolved
  | 'overdue'       // Past promised resolution time
  | 'escalated'     // Escalated to higher authority
  | 'closed-without-resolution'  // Closed without full resolution

/**
 * ResolutionPriority enum for prioritising resolution requests.
 */
export type ResolutionPriority =
  | 'low'        // Standard service request
  | 'medium'     // Urgent but not critical
  | 'high'       // Critical service disruption
  | 'critical'   // Life-impacting or emergency

/**
 * ServiceStandard model representing the published service standard
 * (promise) for resolution time from a government authority.
 * Verified official facts only.
 */
export type ServiceStandard = {
  /** Unique identifier for the service standard */
  id: string
  /** Associated service ID */
  serviceId: string
  /** The published resolution time promise (in hours) */
  promisedResolutionHours: number
  /** The source/authority that published this standard */
  authorityId: string
  /** When the standard was published */
  publishedAt: string
  /** Last time the standard was reviewed/updated */
  lastReviewed: string
  /** Verification status of the standard */
  verificationStatus: VerificationStatus
  /** Sample size used to establish this promise (number of resolution records) */
  sampleSize: number
  /** Minimum sample size required for the promise to be considered reliable */
  minimumSampleSize: number
  /** Bias warning if sample size is below threshold or data shows patterns */
  biasWarning?: BiasWarning
  /** Whether the standard is currently active */
  isActive: boolean
}

/**
 * BiasWarning model explaining any bias warnings attached to a service standard.
 */
export type BiasWarning = {
  /** Type of bias detected */
  type: 'small-sample' | 'outlier' | 'stale-data' | 'conflicting-sources' | 'demographic-gap' | 'regional-gap'
  /** Human-readable description of the bias */
  description: string
  /** Which metric is affected */
  affectedMetric: 'promisedResolutionHours' | 'actualResolutionHours'
  /** Recommended action */
  recommendedAction?: string
}

/**
 * ResolutionMilestone model representing an anonymised user milestone
 * in the service resolution process.
 * User-provided information, marked as such.
 */
export type ResolutionMilestone = {
  /** Unique identifier for the milestone */
  id: string
  /** Associated service ID */
  serviceId: string
  /** User-reported resolution time (in hours) - anonymised */
  actualResolutionHours: number
  /** When the user marked the resolution */
  reportedAt: string
  /** The resolution status at time of reporting */
  resolutionStatus: ResolutionStatus
  /** Priority level of the original request */
  priority: ResolutionPriority
  /** Anonymous location hint (city/region, no personal identifiers) */
  locationHint?: string
  /** Whether the user confirmed the resolution was complete */
  userConfirmed: boolean
  /** Source reference for provenance tracking */
  sourceReference: string
  /** Version date when this milestone was captured */
  versionDate: string
}

/**
 * ResolutionRecord model combining service standard with actual user milestones
 * for analytics comparison.
 * Computed output - derived from official standards and user milestones.
 */
export type ResolutionRecord = {
  /** The associated service standard */
  serviceStandard: ServiceStandard
  /** Associated user milestones (anonymised) */
  milestones: Array<ResolutionMilestone>
  /** Computed average actual resolution time (hours) */
  averageActualResolutionHours: number
  /** Median actual resolution time (hours) */
  medianActualResolutionHours: number
  /** Count of milestones used in computation */
  milestoneCount: number
  /** Count of milestones that met the promised resolution time */
  metPromisedCount: number
  /** Percentage of milestones that met the promised resolution time */
  metPromisedPercentage: number
  /** Whether there's sufficient sample size for reliable analysis */
  hasSufficientSampleSize: boolean
  /** Bias warnings derived from the data */
  derivedBiasWarnings: Array<BiasWarning>
  /** Last updated timestamp */
  lastUpdated: string
}

/**
 * AnalyticsSummary model providing high-level summary statistics
 * for display in the UI.
 */
export type AnalyticsSummary = {
  /** Service ID */
  serviceId: string
  /** Service name (from associated service) */
  serviceName: string
  /** Published resolution time promise (hours) */
  promisedResolutionHours: number
  /** Average actual resolution time from user milestones (hours) */
  averageActualResolutionHours: number
  /** Median actual resolution time (hours) */
  medianActualResolutionHours: number
  /** Sample size (number of milestones) */
  sampleSize: number
  /** Minimum sample size threshold */
  minimumSampleSize: number
  /** Whether sample size meets threshold */
  meetsSampleSizeThreshold: boolean
  /** Bias warnings */
  biasWarnings: Array<{ type: string; description: string }>
  /** Resolution status distribution */
  statusDistribution: Record<ResolutionStatus, number>
  /** Last verified date */
  lastVerified: string
}

/**
 * ComparisonResult model representing the result of comparing
 * service standards against actual user milestones.
 */
export type ComparisonResult = {
  /** The service standard */
  standard: ServiceStandard
  /** The analytics summary */
  summary: AnalyticsSummary
  /** Whether the actual performance meets the promised standard */
  meetsStandard: boolean
  /** Gap between promised and actual (hours), can be negative if actual is better */
  gapHours: number
  /** Confidence level based on sample size and consistency */
  confidenceLevel: 'low' | 'medium' | 'high'
  /** Methodology note explaining the comparison */
  methodologyNote: string
}

/**
 * VerificationStatus enum for tracking verification state.
 */
export type VerificationStatus = 'verified' | 'unverified' | 'expired' | 'disputed'

/**
 * SampleThresholdConfig model for sample size thresholds
 * based on service type and priority.
 */
export type SampleThresholdConfig = {
  /** Service type */
  serviceType: ServiceType
  /** Priority level */
  priority: ResolutionPriority
  /** Minimum sample size required */
  minimumSampleSize: number
  /** Recommended sample size for reliable analytics */
  recommendedSampleSize: number
}

/**
 * ServiceType enum for categorising services.
 */
export type ServiceType =
  | 'helpline'
  | 'grievance-portal'
  | 'permits'
  | 'certificates'
  | 'utility'
  | 'healthcare'
  | 'transport'
  | 'education'
  | 'other'

/**
 * ResolutionTimelineEvent model tracking individual events
 * in the resolution timeline for provenance and audit purposes.
 */
export type ResolutionTimelineEvent = {
  /** Unique identifier for the event */
  id: string
  /** Associated service standard ID */
  serviceStandardId: string
  /** Associated milestone ID (if user-generated) */
  milestoneId?: string
  /** Event type */
  eventType: 'standard-published' | 'standard-reviewed' | 'milestone-reported' | 'reviewer-decision' | 'bias-detected' | 'sample-threshold-met' | 'sample-threshold-not-met'
  /** Timestamp of the event */
  occurredAt: string
  /** User or system that generated the event */
  generatedBy: 'system' | 'user' | 'reviewer' | 'authority'
  /** Event details/notes */
  details?: string
  /** Version date at time of event */
  versionDate: string
}

/**
 * AnalyticsQueryParams model for querying resolution analytics.
 */
export type AnalyticsQueryParams = {
  /** Optional service ID filter */
  serviceId?: string
  /** Optional authority ID filter */
  authorityId?: string
  /** Optional resolution status filter */
  status?: ResolutionStatus
  /** Optional priority filter */
  priority?: ResolutionPriority
  /** Date range start (ISO string) */
  from?: string
  /** Date range end (ISO string) */
  to?: string
  /** Whether to include anonymised user milestones */
  includeUserMilestones: boolean
  /** Whether to include computed analytics */
  includeComputedAnalytics: boolean
}

/**
 * Locale strings for localization support.
 * Keys correspond to UI text that may be localized.
 */
export type LocaleStrings = {
  [key: string]: string
  /** Label for promised resolution time */
  promisedResolution: string
  /** Label for actual resolution time */
  actualResolution: string
  /** Label for sample size */
  sampleSize: string
  /** Label for meeting the promise */
  metPromised: string
  /** Label for not meeting the promise */
  notMetPromised: string
  /** Empty state message when no data available */
  emptyStateNoData: string
  /** Empty state message when below sample threshold */
  emptyStateBelowThreshold: string
  /** Error state message */
  errorStateFailed: string
  /** Warning state message */
  warningStateBias: string
  /** Label for bias warning small sample */
  biasWarningSmallSample: string
  /** Label for bias warning stale data */
  biasWarningStaleData: string
  /** Label for bias warning conflicting sources */
  biasWarningConflictingSources: string
  /** Label for bias warning demographic gap */
  biasWarningDemographicGap: string
  /** Label for bias warning regional gap */
  biasWarningRegionalGap: string
}

/**
 * Default locale strings (English).
 */
export const defaultLocale: LocaleStrings = {
  promisedResolution: 'Promised Resolution Time',
  actualResolution: 'Actual Resolution Time',
  sampleSize: 'Sample Size',
  metPromised: 'Met Promised Resolution Time',
  notMetPromised: 'Did Not Meet Promised Resolution Time',
  emptyStateNoData: 'No resolution data available',
  emptyStateBelowThreshold: 'Insufficient data for analysis - below minimum sample threshold',
  errorStateFailed: 'Failed to load resolution analytics',
  warningStateBias: 'Bias warning detected',
  biasWarningSmallSample: 'Small sample size - promise may not be representative',
  biasWarningStaleData: 'Stale data - promise may be outdated',
  biasWarningConflictingSources: 'Conflicting sources - standard under review',
  biasWarningDemographicGap: 'Demographic gap - data may not reflect all user groups',
  biasWarningRegionalGap: 'Regional gap - data may not reflect all regions',
}
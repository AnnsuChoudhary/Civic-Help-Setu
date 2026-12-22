//
// Civic Service Delivery Promise and Actual Resolution Time Analytics
// Services API
// Feature #3855 | Level 3 Implementation
//

import {
  defaultLocale,
  type LocaleStrings,
} from '../models'
import type {
  ServiceStandard,
  ResolutionMilestone,
  AnalyticsSummary,
  ResolutionRecord,
  ComparisonResult,
  BiasWarning,
  VerificationStatus,
  ResolutionStatus,
  ResolutionPriority,
  ServiceType,
  SampleThresholdConfig,
  ResolutionTimelineEvent,
  AnalyticsQueryParams,
} from '../models'

// In-memory data stores (would be backed by a real database)
let serviceStandardsDB: Array<ServiceStandard> = []
let resolutionMilestonesDB: Array<ResolutionMilestone> = []
let resolutionRecordsDB: Array<ResolutionRecord> = []
let timelineEventsDB: Array<ResolutionTimelineEvent> = []
let sampleThresholdConfigsDB: Array<SampleThresholdConfig> = []

// Initialize with fixture data
function initialiseDatabase() {
  // Sample threshold configurations
  sampleThresholdConfigsDB = [
    {
      serviceType: 'helpline',
      priority: 'low',
      minimumSampleSize: 5,
      recommendedSampleSize: 20,
    },
    {
      serviceType: 'helpline',
      priority: 'medium',
      minimumSampleSize: 10,
      recommendedSampleSize: 30,
    },
    {
      serviceType: 'helpline',
      priority: 'high',
      minimumSampleSize: 15,
      recommendedSampleSize: 40,
    },
    {
      serviceType: 'grievance-portal',
      priority: 'low',
      minimumSampleSize: 3,
      recommendedSampleSize: 15,
    },
    {
      serviceType: 'grievance-portal',
      priority: 'medium',
      minimumSampleSize: 5,
      recommendedSampleSize: 20,
    },
    {
      serviceType: 'grievance-portal',
      priority: 'high',
      minimumSampleSize: 8,
      recommendedSampleSize: 25,
    },
    {
      serviceType: 'permits',
      priority: 'low',
      minimumSampleSize: 5,
      recommendedSampleSize: 25,
    },
    {
      serviceType: 'permits',
      priority: 'medium',
      minimumSampleSize: 10,
      recommendedSampleSize: 30,
    },
    {
      serviceType: 'permits',
      priority: 'high',
      minimumSampleSize: 15,
      recommendedSampleSize: 40,
    },
    {
      serviceType: 'certificates',
      priority: 'low',
      minimumSampleSize: 5,
      recommendedSampleSize: 20,
    },
    {
      serviceType: 'certificates',
      priority: 'medium',
      minimumSampleSize: 10,
      recommendedSampleSize: 25,
    },
    {
      serviceType: 'certificates',
      priority: 'high',
      minimumSampleSize: 15,
      recommendedSampleSize: 35,
    },
  ]

  // Initialize with sample service standards
  serviceStandardsDB = [
    {
      id: 'standard-helpline-112',
      serviceId: 'service-india-mha-helpline',
      authorityId: 'authority-mha-india',
      promisedResolutionHours: 2,
      sampleSize: 45,
      minimumSampleSize: 5,
      publishedAt: '2026-01-15T00:00:00.000Z',
      lastReviewed: '2026-06-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isActive: true,
    },
    {
      id: 'standard-grievance-portal',
      serviceId: 'service-grievance-portal',
      authorityId: 'authority-grievance-body',
      promisedResolutionHours: 7,
      sampleSize: 12,
      minimumSampleSize: 3,
      publishedAt: '2026-02-01T00:00:00.000Z',
      lastReviewed: '2026-06-15T00:00:00.000Z',
      verificationStatus: 'verified',
      isActive: true,
      biasWarning: {
        type: 'small-sample',
        description: 'Sample size below recommended threshold of 20 for reliable analytics',
        affectedMetric: 'promisedResolutionHours',
        recommendedAction: 'Increase sample size or mark under review',
      },
    },
    {
      id: 'standard-permits-construction',
      serviceId: 'service-building-permit',
      authorityId: 'authority-local-municipal',
      promisedResolutionHours: 14,
      sampleSize: 8,
      minimumSampleSize: 5,
      publishedAt: '2026-03-01T00:00:00.000Z',
      lastReviewed: '2026-06-01T00:00:00.000Z',
      verificationStatus: 'verified',
      isActive: true,
    },
  ]

  // Initialize with sample resolution milestones (anonymised user-reported data)
  resolutionMilestonesDB = [
    // Helpline milestones - some meeting promise (2 hours), some not
    {
      id: 'milestone-helpline-1',
      serviceId: 'service-india-mha-helpline',
      actualResolutionHours: 1,
      reportedAt: '2026-11-20T10:30:00.000Z',
      resolutionStatus: 'resolved',
      priority: 'high',
      userConfirmed: true,
      sourceReference: 'standard-helpline-112',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'milestone-helpline-2',
      serviceId: 'service-india-mha-helpline',
      actualResolutionHours: 3,
      reportedAt: '2026-11-21T14:00:00.000Z',
      resolutionStatus: 'resolved',
      priority: 'medium',
      userConfirmed: true,
      sourceReference: 'standard-helpline-112',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'milestone-helpline-3',
      serviceId: 'service-india-mha-helpline',
      actualResolutionHours: 5,
      reportedAt: '2026-11-22T09:00:00.000Z',
      resolutionStatus: 'resolved',
      priority: 'low',
      userConfirmed: true,
      sourceReference: 'standard-helpline-112',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'milestone-helpline-4',
      serviceId: 'service-india-mha-helpline',
      actualResolutionHours: 8,
      reportedAt: '2026-11-23T16:00:00.000Z',
      resolutionStatus: 'overdue',
      priority: 'medium',
      userConfirmed: false,
      sourceReference: 'standard-helpline-112',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'milestone-helpline-5',
      serviceId: 'service-india-mha-helpline',
      actualResolutionHours: 1,
      reportedAt: '2026-11-20T15:00:00.000Z',
      resolutionStatus: 'resolved',
      priority: 'critical',
      userConfirmed: true,
      sourceReference: 'standard-helpline-112',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    // Grievance portal milestones
    {
      id: 'milestone-grievance-1',
      serviceId: 'service-grievance-portal',
      actualResolutionHours: 5,
      reportedAt: '2026-11-18T11:00:00.000Z',
      resolutionStatus: 'resolved',
      priority: 'medium',
      userConfirmed: true,
      sourceReference: 'standard-grievance-portal',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'milestone-grievance-2',
      serviceId: 'service-grievance-portal',
      actualResolutionHours: 10,
      reportedAt: '2026-11-19T14:30:00.000Z',
      resolutionStatus: 'resolved',
      priority: 'high',
      userConfirmed: true,
      sourceReference: 'standard-grievance-portal',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'milestone-grievance-3',
      serviceId: 'service-grievance-portal',
      actualResolutionHours: 20,
      reportedAt: '2026-11-20T09:00:00.000Z',
      resolutionStatus: 'overdue',
      priority: 'medium',
      userConfirmed: false,
      sourceReference: 'standard-grievance-portal',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    // Permits milestones
    {
      id: 'milestone-permits-1',
      serviceId: 'service-building-permit',
      actualResolutionHours: 10,
      reportedAt: '2026-11-18T08:00:00.000Z',
      resolutionStatus: 'resolved',
      priority: 'medium',
      userConfirmed: true,
      sourceReference: 'standard-permits-construction',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'milestone-permits-2',
      serviceId: 'service-building-permit',
      actualResolutionHours: 21,
      reportedAt: '2026-11-19T16:00:00.000Z',
      resolutionStatus: 'overdue',
      priority: 'high',
      userConfirmed: true,
      sourceReference: 'standard-permits-construction',
      versionDate: '2026-12-01T00:00:00.000Z',
    },
  ]
}

// Initialise on import
initialiseDatabase()

/**
 * Get all service standards.
 *
 * @returns Array of ServiceStandard
 */
export function getAllServiceStandards(): ServiceStandard[] {
  return serviceStandardsDB
}

/**
 * Get a service standard by ID.
 *
 * @param standardId The standard ID
 * @returns The standard or undefined
 */
export function getServiceStandardById(standardId: string): ServiceStandard | undefined {
  return serviceStandardsDB.find((s) => s.id === standardId)
}

/**
 * Get all resolution milestones.
 *
 * @returns Array of ResolutionMilestone
 */
export function getAllResolutionMilestones(): ResolutionMilestone[] {
  return resolutionMilestonesDB
}

/**
 * Get resolution milestones for a specific service.
 *
 * @param serviceId The service ID
 * @returns Array of milestones for the service
 */
export function getMilestonesByService(serviceId: string): ResolutionMilestone[] {
  return resolutionMilestonesDB.filter((m) => m.serviceId === serviceId)
}

/**
 * Create a new service standard.
 *
 * @param standard The service standard to create
 * @returns The created service standard
 */
export function createServiceStandard(standard: Omit<ServiceStandard, 'id'>): ServiceStandard {
  const id = `standard-${Date.now()}`
  const newStandard: ServiceStandard = { ...standard, id }
  serviceStandardsDB.push(newStandard)
  return newStandard
}

/**
 * Update a service standard.
 *
 * @param standardId The standard ID to update
 * @param updates The updates to apply
 * @returns The updated standard or undefined
 */
export function updateServiceStandard(
  standardId: string,
  updates: Partial<Omit<ServiceStandard, 'id' | 'serviceId' | 'authorityId'>>,
): ServiceStandard | undefined {
  const index = serviceStandardsDB.findIndex((s) => s.id === standardId)
  if (index === -1) return undefined

  serviceStandardsDB[index] = {
    ...serviceStandardsDB[index],
    ...updates,
    lastReviewed: new Date().toISOString(),
  }

  return serviceStandardsDB[index]
}

/**
 * Delete a service standard.
 *
 * @param standardId The standard ID to delete
 * @returns True if deleted, false if not found
 */
export function deleteServiceStandard(standardId: string): boolean {
  const index = serviceStandardsDB.findIndex((s) => s.id === standardId)
  if (index === -1) return false
  serviceStandardsDB.splice(index, 1)
  return true
}

/**
 * Get all resolution milestones.
 *
 * @returns Array of ResolutionMilestone
 /**
 * Create a new resolution milestone.
 *
 * @param milestone The milestone to create
 * @returns The created milestone
 */
export function createResolutionMilestone(
  milestone: Omit<ResolutionMilestone, 'id' | 'sourceReference' | 'versionDate'>
): ResolutionMilestone {
  const id = `milestone-${Date.now()}`
  const now = new Date().toISOString()
  const newMilestone: ResolutionMilestone = {
    ...milestone,
    id,
    sourceReference: `standard-${milestone.serviceId.split('-')[1] || 'unknown'}`,
    versionDate: now,
  }
  resolutionMilestonesDB.push(newMilestone)
  return newMilestone
}

/**
 * Delete a resolution milestone.
 *
 * @param milestoneId The milestone ID to delete
 * @returns True if deleted, false if not found
 */
export function deleteResolutionMilestone(milestoneId: string): boolean {
  const index = resolutionMilestonesDB.findIndex((m) => m.id === milestoneId)
  if (index === -1) return false
  resolutionMilestonesDB.splice(index, 1)
  return true
}

/**
 * Get all resolution records (computed analytics).
 *
 * @returns Array of ResolutionRecord
 */
export function getAllResolutionRecords(): ResolutionRecord[] {
  return resolutionRecordsDB
}

/**
 * Get a resolution record by service standard ID.
 *
 * @param standardId The service standard ID
 * @returns The resolution record or undefined
 */
export function getResolutionRecordByStandardId(standardId: string): ResolutionRecord | undefined {
  return resolutionRecordsDB.find((r) => r.serviceStandard.id === standardId)
}

/**
 * Compute a resolution record from a service standard and its milestones.
 *
 * @param standardId The service standard ID
 * @returns The computed resolution record or undefined
 */
export function computeResolutionRecord(standardId: string): ResolutionRecord | undefined {
  const standard = getServiceStandardById(standardId)
  if (!standard) return undefined

  const milestones = getMilestonesByService(standard.serviceId)

  if (milestones.length === 0) {
    // No milestones - return empty record
    return {
      serviceStandard: standard,
      milestones: [],
      averageActualResolutionHours: 0,
      medianActualResolutionHours: 0,
      milestoneCount: 0,
      metPromisedCount: 0,
      metPromisedPercentage: 0,
      hasSufficientSampleSize: false,
      derivedBiasWarnings: [],
      lastUpdated: new Date().toISOString(),
    }
  }

  // Calculate statistics
  const resolutionTimes = milestones.map((m) => m.actualResolutionHours)
  const sortedTimes = [...resolutionTimes].sort((a, b) => a - b)

  // Calculate average
  const sum = resolutionTimes.reduce((acc, val) => acc + val, 0)
  const averageActualResolutionHours = Number((sum / resolutionTimes.length).toFixed(2))

  // Calculate median
  const mid = Math.floor(sortedTimes.length / 2)
  let medianActualResolutionHours: number
  if (sortedTimes.length % 2 === 0) {
    medianActualResolutionHours = (sortedTimes[mid - 1] + sortedTimes[mid]) / 2
  } else {
    medianActualResolutionHours = sortedTimes[mid]
  }

  // Count how many met the promised resolution time
  const metPromisedCount = milestones.filter(
    (m) => m.actualResolutionHours <= standard.promisedResolutionHours && m.userConfirmed
  ).length

  const metPromisedPercentage = Number(
    ((metPromisedCount / milestones.length) * 100).toFixed(2)
  )

  // Check sample size threshold
  const hasSufficientSampleSize = milestones.length >= standard.minimumSampleSize

  // Derive bias warnings
  const derivedBiasWarnings: Array<BiasWarning> = []

  // Small sample warning
  if (!hasSufficientSampleSize) {
    derivedBiasWarnings.push({
      type: 'small-sample',
      description: `Sample size of ${milestones.length} is below minimum threshold of ${standard.minimumSampleSize}`,
      affectedMetric: 'promisedResolutionHours',
      recommendedAction: `Increase sample size to at least ${standard.minimumSampleSize} for reliable analytics`,
    })
  }

  // Stale data warning - if last reviewed was more than 6 months ago
  const lastReviewed = new Date(standard.lastReviewed)
  const sixMonthsAgo = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000)
  if (lastReviewed < sixMonthsAgo) {
    derivedBiasWarnings.push({
      type: 'stale-data',
      description: 'Service standard last reviewed more than 6 months ago - promise may be outdated',
      affectedMetric: 'promisedResolutionHours',
      recommendedAction: 'Review and update the service standard',
    })
  }

  // Conflicting sources warning - if standard is disputed
  if (standard.verificationStatus === 'disputed') {
    derivedBiasWarnings.push({
      type: 'conflicting-sources',
      description: 'Service standard is currently disputed - resolution may be unreliable',
      affectedMetric: 'promisedResolutionHours',
      recommendedAction: 'Resolve disputed standard before interpreting analytics',
    })
  }

  // Calculate gap hours
  const gapHours = Number((averageActualResolutionHours - standard.promisedResolutionHours).toFixed(2))

  const record: ResolutionRecord = {
    serviceStandard: standard,
    milestones,
    averageActualResolutionHours,
    medianActualResolutionHours,
    milestoneCount: milestones.length,
    metPromisedCount,
    metPromisedPercentage,
    hasSufficientSampleSize,
    derivedBiasWarnings,
    lastUpdated: new Date().toISOString(),
  }

  // Store the computed record
  const existingIndex = resolutionRecordsDB.findIndex((r) => r.serviceStandard.id === standardId)
  if (existingIndex !== -1) {
    resolutionRecordsDB[existingIndex] = record
  } else {
    resolutionRecordsDB.push(record)
  }

  return record
}

/**
 * Get analytics summary for a service standard.
 *
 * @param standardId The service standard ID
 * @returns The analytics summary
 */
export function getAnalyticsSummary(standardId: string): AnalyticsSummary {
  const record = computeResolutionRecord(standardId)
  if (!record) {
    throw new Error('Resolution record not found for the given standard ID')
  }

  const { serviceStandard, averageActualResolutionHours, medianActualResolutionHours, milestoneCount, metPromisedCount, metPromisedPercentage, hasSufficientSampleSize, derivedBiasWarnings } = record

  // Build status distribution
  const milestones = getMilestonesByService(serviceStandard.serviceId)
  const statusDistribution: Record<ResolutionStatus, number> = {
    pending: 0,
    'in-progress': 0,
    resolved: 0,
    overdue: 0,
    escalated: 0,
    'closed-without-resolution': 0,
  }
  milestones.forEach((m) => {
    if (statusDistribution[m.resolutionStatus] !== undefined) {
      statusDistribution[m.resolutionStatus]!
    }
  })

  return {
    serviceId: serviceStandard.serviceId,
    serviceName: serviceStandard.serviceId, // Would resolve from service lookup in real impl
    promisedResolutionHours: serviceStandard.promisedResolutionHours,
    averageActualResolutionHours,
    medianActualResolutionHours,
    sampleSize: milestoneCount,
    minimumSampleSize: serviceStandard.minimumSampleSize,
    meetsSampleSizeThreshold: hasSufficientSampleSize,
    biasWarnings: derivedBiasWarnings.map((w) => ({ type: w.type, description: w.description })),
    statusDistribution,
    lastVerified: serviceStandard.lastReviewed,
  }
}

/**
 * Get comparison result for a service standard.
 *
 * @param standardId The service standard ID
 * @returns The comparison result
 */
export function getComparisonResult(standardId: string): ComparisonResult {
  const record = computeResolutionRecord(standardId)
  if (!record) {
    throw new Error('Resolution record not found for the given standard ID')
  }

  const { serviceStandard, averageActualResolutionHours, metPromisedCount, metPromisedPercentage, milestones, derivedBiasWarnings } = record

  // Determine if meets standard
  const meetsStandard = metPromisedPercentage >= 80 && record.hasSufficientSampleSize

  // Calculate gap hours
  const gapHours = Number((averageActualResolutionHours - serviceStandard.promisedResolutionHours).toFixed(2))

  // Determine confidence level
  let confidenceLevel: 'low' | 'medium' | 'high'
  if (!record.hasSufficientSampleSize) {
    confidenceLevel = 'low'
  } else if (derivedBiasWarnings.length > 0) {
    confidenceLevel = 'medium'
  } else {
    confidenceLevel = 'high'
  }

  // Methodology note
  const methodologyNote = `Comparison of published service standard (${serviceStandard.promisedResolutionHours}h promised resolution) against ${milestones.length} anonymised user resolution milestones. ` +
    `Average actual resolution: ${averageActualResolutionHours}h (${metPromisedCount}/${milestones.length} met the promised time - ${metPromisedPercentage}%). ` +
    `Sample size threshold: ${serviceStandard.minimumSampleSize}. ` +
    `${derivedBiasWarnings.length > 0 ? 'Bias warnings detected: ' + derivedBiasWarnings.map((w) => w.type).join(', ') : 'No bias warnings.'}`

  return {
    standard: serviceStandard,
    summary: {
      serviceId: serviceStandard.serviceId,
      serviceName: serviceStandard.serviceId,
      promisedResolutionHours: serviceStandard.promisedResolutionHours,
      averageActualResolutionHours,
      medianActualResolutionHours: record.medianActualResolutionHours,
      sampleSize: record.milestoneCount,
      minimumSampleSize: serviceStandard.minimumSampleSize,
      meetsSampleSizeThreshold: record.hasSufficientSampleSize,
      biasWarnings: derivedBiasWarnings.map((w) => ({ type: w.type, description: w.description })),
      statusDistribution: {
        pending: 0,
        'in-progress': 0,
        resolved: milestones.filter((m) => m.resolutionStatus === 'resolved').length,
        overdue: milestones.filter((m) => m.resolutionStatus === 'overdue').length,
        escalated: 0,
        'closed-without-resolution': 0,
      },
    },
    meetsStandard,
    gapHours,
    confidenceLevel,
    methodologyNote,
  }
}

/**
 * Get sample threshold config for a service type and priority.
 *
 * @param serviceType The service type
 * @param priority The priority level
 * @returns The threshold config or undefined
 */
export function getSampleThresholdConfig(serviceType: ServiceType, priority: ResolutionPriority): SampleThresholdConfig | undefined {
  return sampleThresholdConfigsDB.find(
    (c) => c.serviceType === serviceType && c.priority === priority
  )
}

/**
 * Get all sample threshold configs.
 *
 * @returns Array of SampleThresholdConfig
 */
export function getAllSampleThresholdConfigs(): SampleThresholdConfig[] {
  return sampleThresholdConfigsDB
}

/**
 * Record a timeline event for provenance and audit purposes.
 *
 * @param event The timeline event to record
 * @returns The recorded event
 */
export function recordTimelineEvent(event: Omit<ResolutionTimelineEvent, 'id'>): ResolutionTimelineEvent {
  const id = `event-${Date.now()}`
  const newEvent: ResolutionTimelineEvent = {
    ...event,
    id,
  }
  timelineEventsDB.push(newEvent)
  return newEvent
}

/**
 * Get timeline events for a service standard.
 *
 * @param standardId The service standard ID
 * @returns Array of timeline events
 */
export function getTimelineEventsByStandard(standardId: string): ResolutionTimelineEvent[] {
  return timelineEventsDB.filter((e) => e.serviceStandardId === standardId)
}

/**
 * Query resolution analytics with filters.
 *
 * @param params Query parameters
 * @returns Array of resolution records matching the query
 */
export function queryAnalytics(params: AnalyticsQueryParams): Array<ResolutionRecord> {
  let records = [...resolutionRecordsDB]

  // Filter by service ID
  if (params.serviceId) {
    records = records.filter((r) => r.serviceStandard.serviceId === params.serviceId)
  }

  // Filter by authority ID
  if (params.authorityId) {
    records = records.filter((r) => r.serviceStandard.authorityId === params.authorityId)
  }

  // Filter by status
  if (params.status) {
    records = records.filter((r) => {
      const milestones = r.milestones.filter((m) => m.resolutionStatus === params.status)
      return milestones.length > 0
    })
  }

  // Filter by date range
  if (params.from) {
    records = records.filter((r) => {
      const milestonesAfter = r.milestones.filter(
        (m) => new Date(m.reportedAt) >= new Date(params.from!)
      )
      return milestonesAfter.length > 0
    })
  }

  if (params.to) {
    records = records.filter((r) => {
      const milestonesBefore = r.milestones.filter(
        (m) => new Date(m.reportedAt) <= new Date(params.to!)
      )
      return milestonesBefore.length > 0
    })
  }

  // Filter by user milestones inclusion
  if (!params.includeUserMilestones) {
    // Return only records with milestones
    records = records.filter((r) => r.milestones.length > 0)
  }

  // Filter by computed analytics inclusion
  if (!params.includeComputedAnalytics) {
    records = records.filter((r) => r.milestones.length > 0)
  }

  return records
}

/**
 * Get localized locale strings.
 *
 * @returns Default locale strings
 */
export function getLocaleStrings(): LocaleStrings {
  return { ...defaultLocale }
}

/**
 * Initialize the database with fixture data.
 * In a real implementation, this would load from a backend API.
 */
export function initialiseAnalyticsDatabase(): void {
  // Re-initialise (reset) the databases
  initialiseDatabase()
}
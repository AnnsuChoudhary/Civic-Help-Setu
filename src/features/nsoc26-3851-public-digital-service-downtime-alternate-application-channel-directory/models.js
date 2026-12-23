//
// Public Digital Service Downtime and Alternate Application Channel Directory
// Feature #3851 | Level 3 Implementation
//
// Data models for verified government service URLs, official fallbacks and support channels,
// outage observations, and anti-phishing verification queue.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3851
//

/**
 * DowntimeEvent model representing a verified digital service downtime incident.
 * Verified official facts only.
 */
export type DowntimeEvent = {
  /** Unique identifier for the downtime event */
  id: string
  /** Associated service URL or identifier */
  serviceId: string
  /** The government service URL affected */
  serviceUrl: string
  /** The authority/government body that operates the service */
  authority: string
  /** When the downtime started (ISO date) */
  startedAt: string
  /** When the downtime ended (ISO date, or null if ongoing) */
  endedAt: string | null
  /** The duration of the downtime in minutes */
  durationMinutes: number
  /** The impact description (e.g., "online applications unavailable", "payments delayed") */
  impact: string
  /** Verification status of the downtime report */
  verificationStatus: VerificationStatus
  /** When the downtime was first reported/verified */
  verifiedAt: string
  /** Source URL where the downtime was confirmed */
  sourceUrl: string
  /** Version date when this record was created */
  versionDate: string
  /** Change history for provenance tracking */
  history: Array<{
    version: number
    at: string
    by: string
    action: 'created' | 'edited' | 'published' | 'withdrawn'
    changes: Array<{ field: string; from: string; to: string }>
  }>
}

/**
 * AlternateApplicationChannel model representing an official fallback channel.
 * Verified official facts only.
 */
export type AlternateApplicationChannel = {
  /** Unique identifier for the alternate channel */
  id: string
  /** Name of the alternate application channel */
  name: string
  /** Type of channel (website, mobile app, physical counter, helpline) */
  channelType: 'website' | 'mobile-app' | 'physical-counter' | 'helpline' | 'other'
  /** The URL or identifier for the channel */
  channelUrl: string
  /** The government body operating the channel */
  authority: string
  /** Jurisdiction served (city, district, state, national) */
  jurisdiction: string
  /** Whether the channel is currently active */
  isActive: boolean
  /** When the channel was last verified */
  lastVerifiedAt: string
  /** Source URL where the channel was confirmed */
  sourceUrl: string
  /** Version date when this record was created */
  versionDate: string
  /** Change history for provenance tracking */
  history: Array<{
    version: number
    at: string
    by: string
    action: 'created' | 'edited' | 'published' | 'withdrawn'
    changes: Array<{ field: string; from: string; to: string }>
  }>
}

/**
 * AntiPhishingEntry model representing an anti-phishing verification queue entry.
 * User-provided information, marked as such.
 */
export type AntiPhishingEntry = {
  /** Unique identifier for the anti-phishing entry */
  id: string
  /** The suspicious URL or domain reported */
  suspiciousUrl: string
  /** The legitimate official URL being impersonated */
  legitimateUrl: string
  /** Who reported this (user or system) */
  reportedBy: 'user' | 'system' | 'reviewer'
  /** When it was reported */
  reportedAt: string
  /** Current verification status */
  verificationStatus: VerificationStatus
  /** Plain-language explanation of why it's flagged */
  explanation: string
  /** Whether the user provided additional context */
  userProvidedContext: string | null
  /** Version date when this entry was created */
  versionDate: string
  /** Change history for provenance tracking */
  history: Array<{
    version: number
    at: string
    by: string
    action: 'created' | 'edited' | 'published' | 'withdrawn'
    changes: Array<{ field: string; from: string; to: string }>
  }>
}

/**
 * VerificationStatus enum for tracking verification state of all records.
 */
export type VerificationStatus = 'verified' | 'unverified' | 'stale' | 'disputed'

/**
 * DowntimeQueryParams model for querying downtime events.
 */
export type DowntimeQueryParams = {
  /** Optional service URL filter */
  serviceId?: string
  /** Optional authority filter */
  authority?: string
  /** Optional verification status filter */
  verificationStatus?: VerificationStatus
  /** Date range start (ISO string) */
  from?: string
  /** Date range end (ISO string) */
  to?: string
  /** Whether to include stale/old entries */
  includeStale: boolean
}

/**
 * AlternateChannelQueryParams model for querying alternate channels.
 */
export type AlternateChannelQueryParams = {
  /** Optional authority filter */
  authority?: string
  /** Optional jurisdiction filter */
  jurisdiction?: string
  /** Optional channel type filter */
  channelType?: 'website' | 'mobile-app' | 'physical-counter' | 'helpline' | 'other'
  /** Whether to include inactive channels */
  includeInactive: boolean
}

/**
 * Locale strings for localization support.
 * Keys correspond to UI text that may be localized.
 */
export type LocaleStrings = {
  [key: string]: string
  /** Empty state message when no downtime events available */
  emptyStateNoDowntime: string
  /** Empty state message when no alternate channels available */
  emptyStateNoChannels: string
  /** Error state message */
  errorStateFailed: string
  /** Warning state message for stale data */
  warningStateStaleData: string
  /** Info state message for disputed entries */
  infoStateDisputed: string
  /** Label for verification status verified */
  verificationStatusVerified: string
  /** Label for verification status unverified */
  verificationStatusUnverified: string
  /** Label for verification status stale */
  verificationStatusStale: string
  /** Label for verification status disputed */
  verificationStatusDisputed: string
  /** Label for downtime duration */
  downtimeDuration: string
  /** Label for last verified */
  lastVerified: string
  /** Empty state message when below verification threshold */
  emptyStateBelowVerification: string
  /** Label for channel type website */
  channelTypeWebsite: string
  /** Label for channel type mobile app */
  channelTypeMobileApp: string
  /** Label for channel type physical counter */
  channelTypePhysicalCounter: string
  /** Label for channel type helpline */
  channelTypeHelpline: string
  /** Label for channel type other */
  channelTypeOther: string
}

/**
 * Default locale strings (English).
 */
export const defaultLocale: LocaleStrings = {
  emptyStateNoDowntime: 'No verified digital service downtime events available',
  emptyStateNoChannels: 'No verified alternate application channels available',
  errorStateFailed: 'Failed to load directory data',
  warningStateStaleData: 'Stale data - some entries may be outdated',
  infoStateDisputed: 'Some entries are disputed and under review',
  verificationStatusVerified: 'Verified',
  verificationStatusUnverified: 'Unverified',
  verificationStatusStale: 'Stale',
  verificationStatusDisputed: 'Disputed',
  downtimeDuration: 'Duration',
  lastVerified: 'Last Verified',
  emptyStateBelowVerification: 'No downtime events within the selected date range',
  channelTypeWebsite: 'Website',
  channelTypeMobileApp: 'Mobile App',
  channelTypePhysicalCounter: 'Physical Counter',
  channelTypeHelpline: 'Helpline',
  channelTypeOther: 'Other',
}
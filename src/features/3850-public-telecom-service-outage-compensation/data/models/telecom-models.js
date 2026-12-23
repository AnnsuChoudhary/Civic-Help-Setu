// # Typed Models for Public Telecom Service Outage and Consumer Compensation Guide (#3850)
// Defines the data models used throughout the application for telecom service
// outage reporting, compensation claims, and escalation workflow.
//
// Strict Non-Inference Rule:
// - Missing fields remain `null` and are surfaced as unavailable/unconfirmed
// - Never invent compensation amounts, deadlines, eligibility criteria, or regulatory thresholds

/**
 * Service type categories for telecom outage reporting
 */
export const ServiceType = {
  BROADBAND: 'broadband',
  MOBILE: 'mobile',
  DTH: 'dth',
  LANDLINE: 'landline',
  FIBER: 'fiber',
  WIRELESS: 'wireless',
};

/**
 * Severity levels for service outages
 */
export const SeverityLevel = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  INFO: 'info',
};

/**
 * Outage status stages
 */
export const OutageStatus = {
  REPORTED: 'reported',
  INVESTIGATING: 'investigating',
  PARTIAL_RESTORE: 'partial_restore',
  FULL_RESTORE: 'full_restore',
  RESOLVED: 'resolved',
  COMPENSATED: 'compensated',
};

/**
 * Compensation claim status
 */
export const CompensationStatus = {
  NOT_CLAIMED: 'not-claimed',
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  PAID: 'paid',
  DISPUTED: 'disputed',
};

/**
 * Escalation level
 */
export const EscalationLevel = {
  LEVEL_1: 'level-1',
  LEVEL_2: 'level-2',
  LEVEL_3: 'level-3',
  EXECUTIVE: 'executive',
};

/**
 * Type of consumer complaint or claim
 */
export const ClaimType = {
  SERVICE_INTERRUPTION: 'service-interruption',
  OVERCHARGING: 'overcharging',
  QUALITY_ISSUE: 'quality-issue',
  REFUND_REQUEST: 'refund-request',
  PENALTY_CLAIM: 'penalty-claim',
  CONTRACT_BREACH: 'contract-breach',
};

/**
 * Authority that issued a regulation or guideline
 */
export const Authority = {
  TRAI: 'trai',
  DEPARTMENT_OF_TELECOM: 'dot',
  CONSUMER_FORUM: 'consumer-forum',
  COURT: 'court',
  OPERATOR: 'operator',
  OMBUDSMAN: 'ombudsman',
};

/**
 * Represents a telecom service outage report.
 */
export const OutageReport = {
  serviceType: ServiceType.BROADBAND,
  severity: SeverityLevel.MEDIUM,
  status: OutageStatus.REPORTED,
  affectedAreas: [],
  reportedAt: new Date().toISOString(),
  reportedBy: 'user',
  description: '',
  reportedIssue: '',
  duration: undefined,
  startTime: undefined,
  endTime: null,
};

/**
 * Represents a consumer compensation claim.
 */
export const CompensationClaim = {
  id: 'claim_001',
  claimType: ClaimType.SERVICE_INTERRUPTION,
  outageId: 'outage_001',
  claimed: false,
  claimedAmount: null,
  status: CompensationStatus.NOT_CLAIMED,
  eligibility: null,
  supportingEvidence: [],
  assessedAmount: null,
  approvalDate: null,
  paymentDate: null,
  rejectionReason: null,
  lastReviewed: new Date().toISOString(),
};

/**
 * Represents an official source with metadata for citation and freshness tracking.
 */
export const OfficialSource = {
  id: 'src_001',
  type: 'trai_circular',
  authority: Authority.TRAI,
  title: 'TRAI Broadband Compensation Guidelines',
  description: 'TRAI guidelines for broadband compensation',
  canonicalUrl: 'https://trai.gov.in/guidelines',
  effectiveDate: '2024-03-01',
  lastVerified: new Date().toISOString(),
  category: 'compensation-limit',
  notes: null,
  version: '1.0.0',
  reviewerNotes: 'Last verified October 2025',
  createdAt: new Date().toISOString(),
  freshnessTtlDays: 365,
  regulationType: 'trai',
};

/**
 * Represents the routing decision for a given service type and compensation type.
 */
export const RoutingDecision = {
  serviceType: ServiceType.BROADBAND,
  claimType: ClaimType.SERVICE_INTERRUPTION,
  rbiApplicable: false,
  dotApplicable: false,
  applicableSources: [OfficialSource],
  operatorPolicyNotes: null,
  unknownRules: [],
  lastChecked: new Date().toISOString(),
};

/**
 * Represents evidence requirements for a specific outage type and claim.
 */
export const EvidenceRequirements = {
  claimType: ClaimType.SERVICE_INTERRUPTION,
  serviceType: ServiceType.BROADBAND,
  requiredEvidence: [],
  optionalEvidence: [],
  missingWarning: null,
};

/**
 * Represents a checklist item for a compensation claim.
 */
export const ChecklistItem = {
  id: 'cl_001',
  claimType: ClaimType.SERVICE_INTERRUPTION,
  category: 'required',
  title: 'Bill Screenshot',
  description: 'Monthly broadband bill screenshot',
  evidenceType: 'bill-screenshot',
  source: OfficialSource,
  completed: false,
  lastChecked: new Date().toISOString(),
};

/**
 * Represents a printable timeline export for a compensation claim.
 */
export const TimelineExport = {
  claimId: 'claim_001',
  claimType: ClaimType.SERVICE_INTERRUPTION,
  outageReport: OutageReport,
  sourcesReferenced: [OfficialSource],
  keyDates: [],
  checklist: [ChecklistItem],
  generatedAt: new Date().toISOString(),
};

/**
 * Error state types for robust UI handling.
 */
export const OutageError = {
  OFFLINE: 'offline',
  UNSUPPORTED_SERVICE: 'unsupported_service',
  EMPTY_DATA: 'empty_data',
  CONFLICTING_SOURCES: 'conflicting_sources',
  VALIDATION_ERROR: 'validation_error',
  STALE_SOURCE: 'stale_source',
  RATE_LIMITED: 'rate-limited',
  UNKNOWN_ERROR: 'unknown_error',
};

/**
 * Staleness threshold in days for source freshness monitoring.
 */
export const STALENESS_THRESHOLD_DAYS = 90;

/**
 * Default freshness TTL for telecom sources (365 days = 1 year).
 */
export const DEFAULT_FRESHNESS_TTL_DAYS = 365;

/**
 * Source type labels for UI display.
 */
export const SOURCE_TYPE_LABELS = {
  trai_circular: 'TRAI Circular',
  trai_regulation: 'TRAI Regulation',
  dot_guideline: 'DoT Guideline',
  consumer_forum_judgement: 'Consumer Forum Judgement',
  court_order: 'Court Order',
  operator_policy: 'Operator Policy',
  other: 'Other',
};

/**
 * Authority labels for UI display.
 */
export const AUTHORITY_LABELS = {
  trai: 'TRAI (Telecom Regulatory Authority of India)',
  dot: 'Department of Telecommunications',
  consumer_forum: 'Consumer Forum',
  court: 'Court of Law',
  operator: 'Telecom Operator',
  ombudsman: 'Telecom Ombudsman',
};

/**
 * Service type labels for UI display.
 */
export const SERVICE_TYPE_LABELS = {
  broadband: 'Broadband Internet',
  mobile: 'Mobile/Cellular',
  dth: 'DTH (Direct-to-Home)',
  landline: 'Landline/PSTN',
  fiber: 'Fiber Optic',
  wireless: 'Wireless',
};

/**
 * Severity level labels for UI display.
 */
export const SEVERITY_LEVEL_LABELS = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  info: 'Information',
};

/**
 * Compensation status labels for UI display.
 */
export const COMPENSATION_STATUS_LABELS = {
  not_claimed: 'Not Claimed',
  pending: 'Pending',
  approved: 'Approved',
  paid: 'Paid',
  rejected: 'Rejected',
  disputed: 'Disputed',
};

/**
 * Claim type labels for UI display.
 */
export const CLAIM_TYPE_LABELS = {
  service_interruption: 'Service Interruption',
  overcharging: 'Overcharging',
  quality_issue: 'Quality Issue',
  refund_request: 'Refund Request',
  penalty_claim: 'Penalty Claim',
  contract_breach: 'Contract Breach',
};

/**
 * Rule status enum for tracking the confidence level of a rule.
 */
export const RULE_STATUS = {
  CONFIRMED: 'confirmed',
  UNKNOWN: 'unknown',
  STALE: 'stale',
  CONFLICTING: 'conflicting',
  OPERATOR_SPECIFIC: 'operator-specific',
};

/**
 * Rule status labels for UI display.
 */
export const RULE_STATUS_LABELS = {
  [RULE_STATUS.CONFIRMED]: 'Confirmed - verified from official source',
  [RULE_STATUS.UNKNOWN]: 'Unknown - not found in official sources',
  [RULE_STATUS.STALE]: 'Stale - not verified within threshold',
  [RULE_STATUS.CONFLICTING]: 'Conflicting - sources provide different guidance',
  [RULE_STATUS.OPERATOR_SPECIFIC]: 'Operator-specific - varies by provider',
};

/**
 * Staleness threshold constant.
 */
export const STALE_RULE_STATUS = RULE_STATUS.STALE;

/**
 * Validates that a source is fresh enough to use.
 * @param {Object} source - Source object with lastVerified and freshnessTtlDays
 * @param {Date} [now] - Optional current date for testability
 * @returns {boolean} true if source is fresh
 */
export function isSourceFresh(source, now) {
  if (!source || !source.lastVerified) {
    return false;
  }
  const checkNow = now || new Date();
  const daysSinceLastVerified = (checkNow.getTime() - new Date(source.lastVerified).getTime()) / (1000 * 60 * 60 * 24);
  return daysSinceLastVerified <= (source.freshnessTtlDays || DEFAULT_FRESHNESS_TTL_DAYS);
}

/**
 * Gets a human-readable staleness warning for a source.
 * @param {Object} source - Source object with lastVerified and freshnessTtlDays
 * @param {Date} [now] - Optional current date for testability
 * @returns {string} Warning message or empty string if fresh
 */
export function getSourceStaleWarning(source, now) {
  if (!source) {
    return 'Source verification status unknown. Verify with official channel before relying.';
  }
  const status = isSourceFresh(source, now);
  if (status) {
    return '';
  }
  const daysSinceLastVerified = ((now || new Date()).getTime() - new Date(source.lastVerified).getTime()) / (1000 * 60 * 60 * 24);
  const years = Math.floor(daysSinceLastVerified / 365);
  const months = Math.floor((daysSinceLastVerified % 365) / 30);

  if (years > 0 && months > 0) {
    return `This source has not been verified in ${years} year${years > 1 ? 's' : ''} ${months} month${months > 1 ? 's' : ''}. Verify with official channel before relying.`;
  } else if (years > 0) {
    return `This source has not been verified in ${years} year${years > 1 ? 's' : ''}. Verify with official channel before relying.`;
  } else if (months > 0) {
    return `This source has not been verified in ${months} month${months > 1 ? 's' : ''}. Verify with official channel before relying.`;
  }
  return '';
}

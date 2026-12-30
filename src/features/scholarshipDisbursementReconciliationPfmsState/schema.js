/**
 * @file schema.js
 * @description Shared enums, freshness thresholds, and structural validators for
 * Issue #6938: Scholarship Disbursement Reconciliation Across PFMS and State Portals.
 */

export const FEATURE_ID = 'scholarship-disbursement-reconciliation-pfms-state';
export const ISSUE_NUMBER = 6938;
export const SCHEMA_VERSION = '1.0.0';
export const CATALOG_RULE_VERSION = '2026.12-r1';
export const DEFAULT_REFERENCE_DATE = '2026-12-30';
export const AGING_AFTER_DAYS = 90;
export const STALE_AFTER_DAYS = 180;

export const GOVERNANCE_TIERS = Object.freeze([
  'central',
  'state',
  'district',
  'local_body',
]);

export const GOVERNANCE_TIER_LABELS = Object.freeze({
  central: 'Central / Union (NSP, PFMS, DBT Bharat)',
  state: 'State / UT Scholarship Portal & Treasury',
  district: 'District Nodal Officer & Treasury / Bank Lead',
  local_body: 'Local Body & Institution Support Layer',
});

export const DATA_QUALITY_STATUSES = Object.freeze([
  'verified',
  'aging',
  'stale',
  'incomplete',
  'conflicting',
  'unavailable',
]);

export const PAYMENT_CHANNELS = Object.freeze([
  {
    id: 'nsp_pfms',
    label: 'Central / NSP scheme paid via PFMS (DBT / APBS)',
    description: 'Application submitted on National Scholarship Portal; payment file sent via PFMS.',
  },
  {
    id: 'state_pfms_integrated',
    label: 'State portal integrated with PFMS (CSS / shared funding)',
    description: 'Applied on State portal; central/state share or DBT routed through PFMS gateway.',
  },
  {
    id: 'state_treasury_non_pfms',
    label: 'State treasury / direct NEFT (non-PFMS or legacy portal)',
    description: 'Disbursed through state IFMS/treasury bill without appearing in standard PFMS NSP tracking.',
  },
  {
    id: 'dual_portal_conflict',
    label: 'Unsure / conflicting status across portals',
    description: 'State portal, PFMS, and bank statement show contradictory or missing messages.',
  },
]);

export const LOCAL_BODY_TYPES = Object.freeze([
  { id: 'gram_panchayat', label: 'Gram Panchayat / Rural Block' },
  { id: 'municipality_town', label: 'Municipality / Nagar Palika / Town Panchayat' },
  { id: 'municipal_corporation', label: 'Municipal Corporation / Nagar Nigam' },
  { id: 'district_autonomous', label: 'Autonomous District Council / Tribal Block' },
]);

export const DISCREPANCY_TYPES = Object.freeze([
  {
    id: 'pending_at_pfms',
    label: 'State/Institute shows sanctioned, PFMS shows pending or no record',
  },
  {
    id: 'apbs_npci_failure',
    label: 'Rejected by bank / Aadhaar-NPCI mapping inactive or mismatch',
  },
  {
    id: 'partial_share_split',
    label: 'Only State share or Central share received (partial disbursement)',
  },
  {
    id: 'pfms_success_no_credit',
    label: 'PFMS shows Payment Success / Credited, bank balance has no credit',
  },
  {
    id: 'account_reversal_or_frozen',
    label: 'Payment failed, returned, or reversed due to dormant/frozen account',
  },
  {
    id: 'portal_unavailable_or_stale',
    label: 'Portal down, blank status, or conflicting dates across screens',
  },
]);

export const RECONCILIATION_STATUSES = Object.freeze([
  'draft_check',
  'awaiting_institute_verification',
  'awaiting_district_nodal',
  'pending_pfms_bill',
  'npci_seeding_pending',
  'bank_trace_requested',
  'partial_share_awaiting_second',
  'grievance_filed',
  'resolved_credited',
  'data_unavailable',
]);

export const RECONCILIATION_STATUS_LABELS = Object.freeze({
  draft_check: 'Initial Check (Draft)',
  awaiting_institute_verification: 'Awaiting Institute Verification',
  awaiting_district_nodal: 'Awaiting District Nodal Officer',
  pending_pfms_bill: 'Pending PFMS Bill / Treasury Push',
  npci_seeding_pending: 'NPCI / Aadhaar Seeding Action Needed',
  bank_trace_requested: 'Bank UTR / Credit Trace Requested',
  partial_share_awaiting_second: 'Partial Share Received — Second Share Pending',
  grievance_filed: 'Official Grievance Filed',
  resolved_credited: 'Resolved — Verified in Bank Statement',
  data_unavailable: 'Portal Data Unavailable / Unverified',
});

export const RECORD_PROVENANCE_TYPES = Object.freeze({
  OFFICIAL_REFERENCE: 'official_reference',
  USER_ENTERED: 'user_entered',
  ILLUSTRATIVE_SAMPLE: 'illustrative_sample',
});

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  { id: 'outdated_url', label: 'Broken, redirected, or changed official portal URL' },
  { id: 'wrong_authority', label: 'Incorrect nodal officer, department, or tier mapping' },
  { id: 'rule_update', label: 'Updated PFMS/DBT rule, share ratio, or circular version' },
  { id: 'missing_state_portal', label: 'Missing state/UT treasury or scholarship portal' },
  { id: 'conflicting_guidance', label: 'Conflicting disbursement guidance across official sources' },
]);

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value.trim())) {
    return false;
  }
  const trimmed = value.trim();
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(trimmed);
}

export function validateSourceMetadata(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }

  if (!source.id || typeof source.id !== 'string') {
    errors.push('Missing source id.');
  }
  if (!source.title || typeof source.title !== 'string') {
    errors.push('Missing source title.');
  }
  if (!source.authority || typeof source.authority !== 'string') {
    errors.push('Missing authority name.');
  }
  if (!source.geography || typeof source.geography !== 'string') {
    errors.push('Missing geography.');
  }
  if (!source.ruleVersion || typeof source.ruleVersion !== 'string') {
    errors.push('Missing ruleVersion.');
  }
  if (!GOVERNANCE_TIERS.includes(source.tier)) {
    errors.push(`Invalid governance tier: ${String(source.tier)}`);
  }
  if (!DATA_QUALITY_STATUSES.includes(source.dataStatus)) {
    errors.push(`Invalid dataStatus: ${String(source.dataStatus)}`);
  }
  if (!isIsoDate(source.lastVerifiedDate)) {
    errors.push(`Invalid ISO lastVerifiedDate: ${String(source.lastVerifiedDate)}`);
  }
  if (!source.url || typeof source.url !== 'string') {
    errors.push('Missing source URL.');
  }

  return { valid: errors.length === 0, errors };
}

export function validateReconciliationEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Entry must be an object.'] };
  }
  if (!entry.maskedCaseRef || typeof entry.maskedCaseRef !== 'string') {
    errors.push('Missing masked case reference.');
  }
  if (!entry.stateCode || typeof entry.stateCode !== 'string') {
    errors.push('Missing state code.');
  }
  if (!RECONCILIATION_STATUSES.includes(entry.status)) {
    errors.push(`Invalid reconciliation status: ${String(entry.status)}`);
  }
  if (!DISCREPANCY_TYPES.some((item) => item.id === entry.discrepancyType)) {
    errors.push(`Invalid discrepancy type: ${String(entry.discrepancyType)}`);
  }
  if (!Object.values(RECORD_PROVENANCE_TYPES).includes(entry.provenance)) {
    errors.push(`Invalid provenance label: ${String(entry.provenance)}`);
  }
  return { valid: errors.length === 0, errors };
}

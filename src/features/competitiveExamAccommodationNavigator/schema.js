/**
 * @file schema.js
 * @description Shared enums, freshness thresholds, and structural validators for
 * Issue #6939: Competitive Examination Accommodation and Disability Support Navigator.
 */

export const FEATURE_ID =
  'competitive-exam-accommodation-disability-support-navigator';
export const ISSUE_NUMBER = 6939;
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
  central: 'Central / Union Authority',
  state: 'State / UT Commission or Commissionerate',
  district: 'District Medical Board & Exam Administration',
  local_body: 'Local Body & Venue Accessibility Support',
});

export const DATA_QUALITY_STATUSES = Object.freeze([
  'verified',
  'aging',
  'stale',
  'incomplete',
  'conflicting',
  'unavailable',
]);

export const DATA_QUALITY_LABELS = Object.freeze({
  verified: 'Verified',
  aging: 'Aging (91–180 days)',
  stale: 'Stale (>180 days)',
  incomplete: 'Incomplete',
  conflicting: 'Conflicting',
  unavailable: 'Unavailable',
});

export const EXAM_FAMILIES = Object.freeze([
  { id: 'central_recruitment', label: 'Central Recruitment (UPSC / SSC / Railways)' },
  { id: 'central_entrance', label: 'Central Entrance (NTA / National Testing)' },
  { id: 'state_psc_recruitment', label: 'State Public Service Commission (State PSC)' },
  { id: 'district_local_selection', label: 'District / Local-Body Recruitment & Tests' },
]);

export const DISABILITY_PATHWAYS = Object.freeze([
  {
    id: 'benchmark_rpwd_40plus',
    label: 'Benchmark disability (40%+ certificate / UDID held)',
  },
  {
    id: 'specified_difficulty_writing_below40',
    label: 'Specified disability (<40%) with difficulty in writing',
  },
  {
    id: 'pending_or_renewal_udid',
    label: 'Certificate / UDID pending, renewal due, or update needed',
  },
  {
    id: 'temporary_or_unsure',
    label: 'Temporary limitation or unsure which rule applies',
  },
]);

export const ACCOMMODATION_CATEGORIES = Object.freeze([
  { id: 'scribe_or_reader', label: 'Scribe / Reader / Lab Assistant' },
  { id: 'compensatory_time', label: 'Compensatory (Extra) Time' },
  { id: 'accessible_format_assistive', label: 'Accessible Formats & Assistive Aids' },
  { id: 'accessible_centre_seating', label: 'Accessible Centre, Ground Floor & Seating' },
]);

export const LOCAL_BODY_TYPES = Object.freeze([
  { id: 'municipal_corporation', label: 'Municipal Corporation / Nagar Nigam' },
  { id: 'municipality_town', label: 'Municipality / Nagar Palika / Town Panchayat' },
  { id: 'block_taluk', label: 'Block / Taluk / Mandal Headquarters' },
  { id: 'gram_panchayat', label: 'Gram Panchayat / Rural Cluster Centre' },
]);

export const TRACKER_STAGES = Object.freeze([
  'planning_rules',
  'preparing_documents',
  'submitted_to_authority',
  'admit_card_check',
  'escalation_review',
  'exam_completed',
]);

export const TRACKER_STAGE_LABELS = Object.freeze({
  planning_rules: '1. Reviewing exam rules',
  preparing_documents: '2. Preparing documents',
  submitted_to_authority: '3. Request filed with authority',
  admit_card_check: '4. Verifying admit card / allotment',
  escalation_review: '5. Representation / escalation open',
  exam_completed: '6. Exam completed (closed)',
});

export const RECORD_PROVENANCE_TYPES = Object.freeze([
  'user_entered',
  'illustrative_sample',
]);

export const CORRECTION_ISSUE_TYPES = Object.freeze([
  { id: 'outdated_url', label: 'Broken or outdated official URL' },
  { id: 'wrong_authority', label: 'Wrong authority or nodal office' },
  { id: 'rule_update', label: 'Newer exam circular / rule amendment' },
  { id: 'missing_state_rule', label: 'Missing state/district variation' },
  { id: 'conflicting_info', label: 'Conflicting guidance across portals' },
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }
  const requiredStrings = [
    'id',
    'title',
    'authority',
    'sourceUrl',
    'geography',
    'ruleVersion',
    'fallbackChannel',
  ];
  requiredStrings.forEach((field) => {
    if (typeof source[field] !== 'string' || !source[field].trim()) {
      errors.push(`Missing required field: ${field}`);
    }
  });
  if (!GOVERNANCE_TIERS.includes(source.tier)) {
    errors.push(`Invalid governance tier: ${String(source.tier)}`);
  }
  if (source.lastVerifiedDate !== null && !isValidIsoDate(source.lastVerifiedDate)) {
    errors.push(`Invalid lastVerifiedDate: ${String(source.lastVerifiedDate)}`);
  }
  if (
    source.qualityFlag !== undefined &&
    source.qualityFlag !== null &&
    !DATA_QUALITY_STATUSES.includes(source.qualityFlag)
  ) {
    errors.push(`Invalid qualityFlag: ${String(source.qualityFlag)}`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateChecklistEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object') {
    return { valid: false, errors: ['Entry must be an object.'] };
  }
  if (!EXAM_FAMILIES.some((f) => f.id === entry.examFamily)) {
    errors.push('Invalid exam family.');
  }
  if (!ACCOMMODATION_CATEGORIES.some((c) => c.id === entry.categoryId)) {
    errors.push('Invalid accommodation category.');
  }
  if (!TRACKER_STAGES.includes(entry.stage)) {
    errors.push('Invalid preparation stage.');
  }
  if (!RECORD_PROVENANCE_TYPES.includes(entry.provenance)) {
    errors.push('Invalid provenance marker.');
  }
  if (entry.officiallyConfirmed !== false) {
    errors.push('Local preparation entries cannot be marked officially confirmed.');
  }
  if (entry.targetDate && !isValidIsoDate(entry.targetDate)) {
    errors.push('Invalid targetDate format (expected YYYY-MM-DD).');
  }
  return { valid: errors.length === 0, errors };
}

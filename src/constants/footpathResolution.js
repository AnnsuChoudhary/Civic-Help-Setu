/**
 * Versioned constants, enumerations, freshness policies, and privacy boundaries
 * for the Footpath Encroachment and Accessible Walking Route Resolution Planner
 * (#4296, extending the #4316 baseline and distinct from #757 /pedestrian-barrier-map).
 *
 * Shared between browser components and the serverless API handler (Node ESM safe).
 */

export const FOOTPATH_SCHEMA_VERSION = '1.0.0';
export const FOOTPATH_DRAFT_SCHEMA_VERSION = 1;
export const FOOTPATH_API_BASE = '/api/footpath-resolution';
export const FOOTPATH_STORAGE_KEY = 'chs_footpath_resolution_v1';

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'institutional',
]);

export const AUTHORITY_LEVEL_LABELS = Object.freeze({
  central: 'Central government / National Highways & accessibility policy',
  state: 'State / UT Public Works, urban transport & state grievance portal',
  district: 'District administration / PWD Division / Collectorate',
  municipal: 'Municipal Corporation / ULB / Panchayat street custodian',
  institutional: 'Campus / Industrial Estate / Cantonment / institutional facilities office',
});

export const RECORD_CATEGORIES = Object.freeze([
  'encroachment_reporting',
  'complaint_status_followup',
  'accessibility_standards',
  'state_grievance_portal',
  'district_coordination',
  'institutional_boundary',
  'national_policy_framework',
  'central_grievance_rti',
  'highway_scope_boundary',
]);

export const RECORD_CATEGORY_LABELS = Object.freeze({
  encroachment_reporting: 'Footpath obstruction & encroachment reporting channel',
  complaint_status_followup: 'Complaint status tracking & reinspection follow-up',
  accessibility_standards: 'Accessible pedestrian design & barrier-free guidance',
  state_grievance_portal: 'State / UT grievance & public works routing',
  district_coordination: 'District PWD / Collectorate coordination',
  institutional_boundary: 'Campus / private estate pedestrian route responsibility',
  national_policy_framework: 'Central ministry urban & accessibility policy framework',
  central_grievance_rti: 'Central grievance / RTI portal (central bodies only)',
  highway_scope_boundary: 'Non-municipal highway right-of-way scope boundary',
});

export const VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'partial',
  'conflicting',
  'unverified',
  'unsupported',
  'missing',
  'retired',
]);

export const VERIFICATION_STATUS_LABELS = Object.freeze({
  verified: 'Verified public reference',
  partial: 'Partial data — confirm local ward/portal scope directly',
  conflicting: 'Conflicting records — verify current order with issuer',
  unverified: 'Unverified — maintainer review required',
  unsupported: 'Outside municipal footpath complaint portal scope',
  missing: 'Local directory contact missing',
  retired: 'Retired record',
});

export const FRESHNESS_TIERS = Object.freeze([
  'grievance_helpline',
  'encroachment_sop',
  'accessibility_standard_guideline',
  'statutory_national_policy',
]);

/**
 * Configurable review intervals (days) based on information volatility.
 * Records past their threshold are flagged visibly and blocked from appearing
 * as current verified facts (`canPresentAsCurrentVerified: false`).
 */
export const FRESHNESS_MAX_AGE_DAYS = Object.freeze({
  grievance_helpline: 30,
  encroachment_sop: 60,
  accessibility_standard_guideline: 90,
  statutory_national_policy: 180,
});

export const FRESHNESS_TIER_LABELS = Object.freeze({
  grievance_helpline: 'Complaint portals & helplines (30-day review)',
  encroachment_sop: 'Municipal encroachment & street SOPs (60-day review)',
  accessibility_standard_guideline: 'Accessibility design guidelines (90-day review)',
  statutory_national_policy: 'Central policy & statutory portals (180-day review)',
});

export const ROAD_OWNER_OPTIONS = Object.freeze([
  'unknown',
  'municipal',
  'state_pwd',
  'national_highway',
  'district_panchayat',
  'institutional',
]);

export const ROAD_OWNER_LABELS = Object.freeze({
  unknown: 'Unknown — confirm road custodian before reporting',
  municipal: 'Municipal Corporation / ULB street & footpath',
  state_pwd: 'State Public Works Department (PWD) road',
  national_highway: 'National Highway / Expressway corridor (NHAI / MoRTH)',
  district_panchayat: 'District / Rural Panchayat road',
  institutional: 'Institutional campus / industrial estate / cantonment / private enclave',
});

export const FOOTPATH_ISSUE_TYPES = Object.freeze([
  'not_selected',
  'blocked_footpath_encroachment',
  'missing_broken_curb_ramp',
  'tactile_paving_discontinuity',
  'broken_footpath_missing_link',
  'unsafe_crossing_or_detour',
  'vending_or_temporary_work_spill',
  'repeat_obstruction_followup',
]);

export const FOOTPATH_ISSUE_LABELS = Object.freeze({
  not_selected: 'Select the pedestrian barrier or encroachment category',
  blocked_footpath_encroachment: 'Blocked footpath or surface obstruction',
  missing_broken_curb_ramp: 'Missing, steep, or damaged curb ramp',
  tactile_paving_discontinuity: 'Missing, broken, or obstructed tactile paving',
  broken_footpath_missing_link: 'Broken paving, open gap, or missing pedestrian link',
  unsafe_crossing_or_detour: 'Unsafe crossing gap or interrupted accessible detour',
  vending_or_temporary_work_spill: 'Temporary works, debris, or stall spill blocking passage',
  repeat_obstruction_followup: 'Repeat obstruction or unresolved complaint follow-up',
});

export const MOBILITY_NEEDS_OPTIONS = Object.freeze([
  'general_pedestrian',
  'wheelchair_or_wheeled',
  'low_vision_tactile',
  'stroller_or_senior',
]);

export const MOBILITY_NEEDS_LABELS = Object.freeze({
  general_pedestrian: 'General pedestrian route continuity',
  wheelchair_or_wheeled: 'Wheelchair / mobility aid (step-free, curb ramps, firm width)',
  low_vision_tactile: 'Blind / low-vision (tactile cues, overhanging hazard clearance)',
  stroller_or_senior: 'Senior citizen / stroller / safe crossing pace',
});

export const LINK_SEGMENTS = Object.freeze([
  { key: 'ab', label: 'A → B (Start approach)', group: 'main' },
  { key: 'bc', label: 'B → C (Primary stretch)', group: 'main' },
  { key: 'cd', label: 'C → D (Destination approach)', group: 'main' },
  { key: 'ae', label: 'A → E (Alternative link 1)', group: 'alt' },
  { key: 'ed', label: 'E → D (Alternative link 2)', group: 'alt' },
]);

export const LINK_CONDITIONS = Object.freeze([
  'Unchecked',
  'Passage observed',
  'Obstruction',
  'Broken surface',
  'Missing footpath',
  'Blocked ramp',
  'Crossing gap',
  'Steps',
]);

export const DETOUR_ACCESS_CHECKS = Object.freeze([
  'Step-free with usable ramps',
  'Clear width and firm surface',
  'Crossings usable',
  'Wayfinding and tactile cues checked',
]);

export const EVIDENCE_CHECKLIST_TAGS = Object.freeze([
  'Dated observation',
  'Redacted photograph',
  'Detour sketch',
  'Complaint acknowledgement',
  'Authority response',
]);

export const WORK_PROGRESS_STAGES = Object.freeze([
  'Preparing',
  'Reported',
  'Acknowledged',
  'Work reported',
  'Closure reported',
  'Still blocked on revisit',
  'Passage observed on revisit',
]);

export const DEFAULT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'confirm_custodian',
    step: 1,
    label: 'Confirmed likely road custodian (Municipal / PWD / NHAI / Institutional) without guessing from proximity',
  },
  {
    id: 'sketch_main_and_alt',
    step: 1,
    label: 'Recorded blocked links on main path (A–B–C–D) and checked all links + access cues on detour (A–E–D)',
  },
  {
    id: 'safe_public_observation',
    step: 2,
    label: 'Captured dated observation strictly from a safe public spot without entering traffic or confronting anyone',
  },
  {
    id: 'redact_personal_data',
    step: 3,
    label: 'Removed faces, house numbers, vehicle plates, phone numbers, Aadhaar, and EXIF metadata before export',
  },
  {
    id: 'neutral_description',
    step: 3,
    label: 'Described physical obstruction and accessibility impact neutrally without accusing individuals',
  },
  {
    id: 'retain_receipt',
    step: 4,
    label: 'Retained official complaint number privately and planned a dated revisit check after authority update',
  },
]);

export const CORRECTION_REASONS = Object.freeze([
  'broken_official_link',
  'wrong_jurisdiction_mapping',
  'conflicting_rule_or_date',
  'stale_or_outdated_guidance',
  'missing_authority_contact',
  'classification_dispute',
  'accessibility_evaluation_dispute',
]);

export const CORRECTION_REASON_LABELS = Object.freeze({
  broken_official_link: 'Broken or changed official portal URL',
  wrong_jurisdiction_mapping: 'Wrong road custodian or jurisdiction tier mapped',
  conflicting_rule_or_date: 'Conflicting official guidance or document date',
  stale_or_outdated_guidance: 'Outdated or superseded circular / procedure',
  missing_authority_contact: 'Missing official authority contact or status channel',
  classification_dispute: 'Automated authority or category classification seems wrong',
  accessibility_evaluation_dispute: 'Automated detour or barrier cue appears inaccurate',
});

export const SUBMISSION_KINDS = Object.freeze(['source_correction', 'classification_appeal']);

export const SUBMISSION_KIND_LABELS = Object.freeze({
  source_correction: 'Source record correction request',
  classification_appeal: 'Automated classification / mapping appeal',
});

export const APPEAL_TARGETS = Object.freeze([
  'source_record',
  'authority_mapping',
  'route_detour_evaluation',
  'freshness_classification',
]);

export const APPEAL_TARGET_LABELS = Object.freeze({
  source_record: 'Published catalog source record',
  authority_mapping: '5-tier road custodian mapping',
  route_detour_evaluation: 'Automated detour / barrier evaluation cue',
  freshness_classification: 'Source freshness or status classification',
});

export const REVIEW_ACTIONS = Object.freeze([
  'approve',
  'correct',
  'needs_correction',
  'retire',
  'reopen',
]);

export const REVIEW_ACTION_LABELS = Object.freeze({
  approve: 'Approve as verified source',
  correct: 'Apply field correction & approve',
  needs_correction: 'Flag for correction (block verified display)',
  retire: 'Retire withdrawn / replaced record',
  reopen: 'Reopen retired record for re-verification',
});

export const CORRECTION_RESOLUTIONS = Object.freeze([
  'resolved',
  'dismissed',
  'escalated_to_record_review',
]);

export const CORRECTION_RESOLUTION_LABELS = Object.freeze({
  resolved: 'Resolved — correction confirmed',
  dismissed: 'Dismissed — verified against primary official source',
  escalated_to_record_review: 'Escalated to source record review',
});

export const SORT_OPTIONS = Object.freeze([
  'relevance',
  'authority_tier',
  'last_verified_desc',
  'id_asc',
]);

export const SORT_OPTION_LABELS = Object.freeze({
  relevance: 'Relevance (match score → verified status → authority tier → ID)',
  authority_tier: 'Authority tier (Municipal → District → State → Central → Institutional)',
  last_verified_desc: 'Most recently verified date first',
  id_asc: 'Deterministic Record ID (A–Z)',
});

export const EVIDENCE_POLICY = Object.freeze({
  maxFileBytes: 2 * 1024 * 1024, // 2 MB
  maxImageDimensionPx: 3000,
  maxItems: 5,
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
});

export const FOLLOWUP_LIMITS = Object.freeze({
  maxNoteLength: 600,
  maxCorridorLength: 140,
  maxAppealNoteLength: 500,
  maxCorrectionReasonLength: 240,
});

export const PRIVACY_AND_BOUNDARY_NOTICES = Object.freeze({
  nonSubmission:
    'Civic Help Setu never submits municipal, PWD, or government complaints on your behalf. Always complete final submission directly on the verified official portal.',
  privacyMinimization:
    'Do not enter Aadhaar numbers, PAN, phone numbers, personal emails, passwords, OTPs, bank/UPI details, exact home addresses, or people’s names.',
  evidenceRetention:
    'Local evidence previews and checklist drafts stay strictly inside your browser session (or per-user localStorage only when you click Save Local Draft). Nothing is uploaded to Civic Help Setu servers.',
  neutralObservation:
    'Observations recorded here are resident reports and planning cues — never legal enforcement findings, statutory compliance audits, or verified accessibility certifications.',
  translationBoundary:
    'Interface labels support multilingual display, but official rules, portal text, and statutory citations remain in their original authoritative English wording without silent machine translation.',
});

export const USER_JOURNEY_STEPS = Object.freeze([
  {
    step: 1,
    title: 'Sketch blocked path & accessible detour',
    description:
      'Mark link conditions across A–B–C–D and evaluate bypass A–E–D against step-free, clear-width, crossing, and tactile checks while mapping the 5 authority tiers.',
  },
  {
    step: 2,
    title: 'Verify official channel & freshness',
    description:
      'Search authoritative central, state, municipal, district, and institutional references; inspect staleness flags; or submit zero-PII source corrections and appeals.',
  },
  {
    step: 3,
    title: 'Prepare private stripped evidence',
    description:
      'Complete the preparation checklist, inspect optional photos or PDFs locally with automatic raster EXIF stripping, and save or export a JSON draft without an account.',
  },
  {
    step: 4,
    title: 'Review, edit & submit on official portal',
    description:
      'Edit the structured neutral summary, confirm removal of personal identifiers, print/download with citations, and file directly on the external authority portal.',
  },
]);

/**
 * Versioned constants, enumerations, freshness policies, and privacy boundaries
 * for the Road Excavation Permit and Post-Work Restoration Compliance Tracker
 * (#4295, extending the #4315 baseline and distinct from #2841 /roadworks).
 *
 * Shared between browser components and the serverless API handler (Node ESM safe).
 */

export const ROAD_EXCAVATION_SCHEMA_VERSION = '1.0.0';
export const ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION = 1;
export const ROAD_EXCAVATION_API_BASE = '/api/road-excavation-tracker';
export const ROAD_EXCAVATION_STORAGE_KEY = 'chs_road_excavation_tracker_v1';

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'institutional',
]);

export const AUTHORITY_LEVEL_LABELS = Object.freeze({
  central: 'Central government / National Highway & urban framework',
  state: 'State / UT Public Works & state grievance cell',
  district: 'District administration / PWD Division / Collectorate',
  municipal: 'Municipal Corporation / ULB / Panchayat road custodian',
  institutional: 'Campus / Industrial Estate / Institutional facilities office',
});

export const RECORD_CATEGORIES = Object.freeze([
  'permit_procedure',
  'trench_restoration_sop',
  'municipal_grievance',
  'complaint_status_followup',
  'state_grievance_portal',
  'district_coordination',
  'institutional_boundary',
  'national_policy_framework',
  'central_grievance_rti',
  'highway_scope_boundary',
]);

export const RECORD_CATEGORY_LABELS = Object.freeze({
  permit_procedure: 'Road-cut permit & work period rules',
  trench_restoration_sop: 'Post-work restoration & completion procedure',
  municipal_grievance: 'Municipal complaint filing channel',
  complaint_status_followup: 'Complaint status & reinspection follow-up',
  state_grievance_portal: 'State / UT grievance & public works routing',
  district_coordination: 'District PWD / Collectorate coordination',
  institutional_boundary: 'Institutional / private estate road responsibility',
  national_policy_framework: 'Central ministry policy framework (MoRTH / MoHUA / CPWD)',
  central_grievance_rti: 'Central grievance / RTI portal (central bodies only)',
  highway_scope_boundary: 'Out-of-scope / non-municipal highway boundary',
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
  conflicting: 'Conflicting records — verify signed amendment with issuer',
  unverified: 'Unverified — review required',
  unsupported: 'Outside municipal street-cut portal scope',
  missing: 'Local directory contact missing',
  retired: 'Retired record',
});

export const FRESHNESS_TIERS = Object.freeze([
  'grievance_helpline',
  'permit_procedure_sop',
  'restoration_inspection_norm',
  'statutory_national_policy',
]);

/**
 * Configurable review intervals (days) based on information volatility.
 * Records past their threshold are flagged visibly and blocked from appearing
 * as current verified facts (`canPresentAsCurrentVerified: false`).
 */
export const FRESHNESS_MAX_AGE_DAYS = Object.freeze({
  grievance_helpline: 30,
  permit_procedure_sop: 60,
  restoration_inspection_norm: 90,
  statutory_national_policy: 180,
});

export const FRESHNESS_TIER_LABELS = Object.freeze({
  grievance_helpline: 'Complaint links & helplines (30-day review)',
  permit_procedure_sop: 'Municipal trench & permit SOPs (60-day review)',
  restoration_inspection_norm: 'Restoration & completion norms (90-day review)',
  statutory_national_policy: 'Central policy manuals (180-day review)',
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
  municipal: 'Municipal Corporation / ULB street',
  state_pwd: 'State Public Works Department (PWD) road',
  national_highway: 'National Highway / Expressway (NHAI / MoRTH)',
  district_panchayat: 'District / Rural Panchayat road',
  institutional: 'Institutional campus / industrial estate / private enclave',
});

export const ROAD_EXCAVATION_ISSUE_TYPES = Object.freeze([
  'not_selected',
  'permit_clarification',
  'utility_ownership_mismatch',
  'safety_barriers_missing',
  'restoration_delay',
  'surface_defect_after_restoration',
  'completion_record_missing',
  'follow_up_or_reinspection',
]);

export const ROAD_EXCAVATION_ISSUE_LABELS = Object.freeze({
  not_selected: 'Select an excavation or restoration concern',
  permit_clarification: 'Compare visible work dates against a published permit',
  utility_ownership_mismatch: 'Confirm utility owner or contractor mismatch at site',
  safety_barriers_missing: 'Missing, partial, or unlit safety barriers at excavation',
  restoration_delay: 'Surface restoration appears delayed past stated record date',
  surface_defect_after_restoration: 'Uneven, settled, or damaged surface after restoration',
  completion_record_missing: 'Request documented restoration / completion verification',
  follow_up_or_reinspection: 'Follow up on an unresolved municipal or PWD complaint',
});

export const PERMIT_SOURCE_OPTIONS = Object.freeze([
  'not_checked',
  'published_permit',
  'amended_permit',
  'not_found',
  'conflicting_records',
]);

export const PERMIT_SOURCE_LABELS = Object.freeze({
  not_checked: 'Not yet checked',
  published_permit: 'Published permit / work order seen',
  amended_permit: 'Amended / extended permit seen',
  not_found: 'No published permit found at noticeboard or portal',
  conflicting_records: 'Multiple permit notices or dates conflict',
});

export const UTILITY_OPTIONS = Object.freeze([
  'unknown',
  'water',
  'sewerage',
  'electricity',
  'gas',
  'telecom',
  'stormwater',
  'multiple_or_other',
]);

export const UTILITY_LABELS = Object.freeze({
  unknown: 'Unknown / not displayed',
  water: 'Water supply pipeline',
  sewerage: 'Sewerage / wastewater line',
  electricity: 'Electricity underground cable',
  gas: 'Piped gas distribution',
  telecom: 'Telecom / optical fibre cable (OFC)',
  stormwater: 'Stormwater drain / culvert',
  multiple_or_other: 'Multiple utilities or other agency',
});

export const STRETCH_MATCH_OPTIONS = Object.freeze([
  'unchecked',
  'same_stretch',
  'different_stretch',
  'extent_unclear',
]);

export const STRETCH_MATCH_LABELS = Object.freeze({
  unchecked: 'Stretch not yet compared',
  same_stretch: 'Matches road name and stretch on permit',
  different_stretch: 'Appears to be a different stretch or boundary',
  extent_unclear: 'Permit extent is unclear or partial',
});

export const WORK_STAGE_OPTIONS = Object.freeze([
  'unknown',
  'excavation_underway',
  'trench_open_idle',
  'utility_work_finished',
  'restoration_underway',
  'restoration_reported_complete',
]);

export const WORK_STAGE_LABELS = Object.freeze({
  unknown: 'Unknown / not confirmed',
  excavation_underway: 'Active digging / excavation underway',
  trench_open_idle: 'Trench open with no active work observed',
  utility_work_finished: 'Utility laying finished; backfilling/resurfacing pending',
  restoration_underway: 'Backfilling or resurfacing underway',
  restoration_reported_complete: 'Restoration reported complete on record',
});

export const BARRIER_OPTIONS = Object.freeze([
  'unknown',
  'present_full',
  'partial_or_unlit',
  'not_seen',
]);

export const BARRIER_LABELS = Object.freeze({
  unknown: 'Not observed',
  present_full: 'Continuous barriers & warning signage observed',
  partial_or_unlit: 'Partial barriers, gaps, or missing night warning lights',
  not_seen: 'No safety barriers or warning cones seen around cut',
});

export const SURFACE_OPTIONS = Object.freeze([
  'unknown',
  'open_trench',
  'temporary_patch',
  'uneven_or_settled',
  'restored_appearance',
]);

export const SURFACE_LABELS = Object.freeze({
  unknown: 'Not observed',
  open_trench: 'Open trench / uncompacted soil',
  temporary_patch: 'Temporary gravel / cold-mix patch only',
  uneven_or_settled: 'Sunken, cracked, or uneven reinstated surface',
  restored_appearance: 'Visibly resurfaced (does not by itself confirm certificate)',
});

export const COMPLETION_RECORD_OPTIONS = Object.freeze([
  'not_checked',
  'no_record_found',
  'utility_completion_only',
  'restoration_certificate',
  'conflicting_records',
]);

export const COMPLETION_RECORD_LABELS = Object.freeze({
  not_checked: 'Completion record not checked',
  no_record_found: 'No completion or inspection record found',
  utility_completion_only: 'Utility agency completion note only (no road sign-off)',
  restoration_certificate: 'Road restoration / completion certificate recorded',
  conflicting_records: 'Completion records conflict across agencies',
});

export const DEFAULT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'confirm_road_custodian',
    label: 'Confirmed road-owning authority (Municipal / State PWD / NHAI / Institution)',
  },
  {
    id: 'note_public_permit_ref',
    label: 'Checked published road-cut permit reference and any extension notice',
  },
  {
    id: 'compare_utility_signage',
    label: 'Compared utility name on site board against permit record',
  },
  {
    id: 'inspect_barriers_safely',
    label: 'Recorded safety barrier and pedestrian-passage condition from a safe distance',
  },
  {
    id: 'separate_restoration_dates',
    label: 'Kept excavation end date separate from restoration deadline & completion sign-off',
  },
  {
    id: 'redact_personal_details',
    label: 'Removed faces, license plates, house numbers, phone numbers, and Aadhaar before saving',
  },
  {
    id: 'retain_official_receipt',
    label: 'Kept official portal complaint receipt privately for follow-up',
  },
]);

export const EVIDENCE_POLICY = Object.freeze({
  maxBytes: 2 * 1024 * 1024,
  maxImageDimensionPx: 3000,
  maxItems: 8,
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
});

export const FOLLOWUP_LIMITS = Object.freeze({
  maxEvents: 12,
  maxSummaryLength: 240,
  maxRefLength: 48,
});

export const SORT_OPTIONS = Object.freeze([
  'relevance',
  'authority_tier',
  'last_verified_desc',
  'record_id_asc',
]);

export const SORT_OPTION_LABELS = Object.freeze({
  relevance: 'Best match (exact ID -> keyword fields -> verified status -> ID)',
  authority_tier: 'Authority level (Municipal -> District -> State -> Central -> Institutional)',
  last_verified_desc: 'Most recently verified first',
  record_id_asc: 'Record ID (A -> Z)',
});

export const SUBMISSION_KINDS = Object.freeze(['source_correction', 'classification_appeal']);

export const SUBMISSION_KIND_LABELS = Object.freeze({
  source_correction: 'Report a source error, broken link, or stale policy',
  classification_appeal: 'Appeal an authority routing or automated comparison note',
});

export const CORRECTION_REASONS = Object.freeze([
  'broken_official_link',
  'outdated_policy_or_helpline',
  'wrong_jurisdiction_mapping',
  'conflicting_official_circular',
  'automated_comparison_disagreement',
]);

export const CORRECTION_REASON_LABELS = Object.freeze({
  broken_official_link: 'Broken or inaccessible official .gov.in/.nic.in link',
  outdated_policy_or_helpline: 'Outdated SOP, trench rule, or helpline number',
  wrong_jurisdiction_mapping: 'Road owner or authority level mapping appears inaccurate',
  conflicting_official_circular: 'Newer municipal or PWD circular conflicts with summary',
  automated_comparison_disagreement: 'Dispute automated date/barrier comparison note',
});

export const APPEAL_TARGETS = Object.freeze([
  'authority_mapping',
  'permit_date_comparison',
  'restoration_assessment',
  'source_freshness_status',
]);

export const APPEAL_TARGET_LABELS = Object.freeze({
  authority_mapping: 'Authority / road-owner tier routing',
  permit_date_comparison: 'Permit window vs observation date comparison',
  restoration_assessment: 'Restoration deadline / completion note',
  source_freshness_status: 'Source freshness or verification status badge',
});

export const REVIEW_ACTIONS = Object.freeze([
  'approve',
  'needs_correction',
  'correct',
  'reject',
  'retire',
  'reopen',
]);

export const REVIEW_ACTION_LABELS = Object.freeze({
  approve: 'Approve source & clear dispute',
  needs_correction: 'Flag for correction',
  correct: 'Publish corrected source metadata',
  reject: 'Reject unsupported correction request',
  retire: 'Retire outdated or superseded record',
  reopen: 'Reopen retired record for review',
});

export const CORRECTION_RESOLUTIONS = Object.freeze(['resolved', 'dismissed', 'escalated']);

export const CORRECTION_RESOLUTION_LABELS = Object.freeze({
  resolved: 'Resolved — catalog or guidance updated',
  dismissed: 'Dismissed — current official source verified',
  escalated: 'Escalated to senior jurisdiction maintainer',
});

export const USER_JOURNEY_STEPS = Object.freeze([
  {
    id: 'step-1-discovery',
    step: 1,
    title: 'Identify road owner & applicable jurisdiction',
    detail:
      'Confirm whether the excavated road belongs to a Municipal Corporation, State PWD, District/Panchayat, National Highway (NHAI/MoRTH), or private campus before relying on city grievance portals.',
    authorityTier: 'municipal',
  },
  {
    id: 'step-2-permit',
    step: 2,
    title: 'Compare published permit, stretch & utility agency',
    detail:
      'Check the site noticeboard or municipal trench SOP for permit reference, stretch limits, utility owner, and approved work window (keep amendments separate from initial permits).',
    authorityTier: 'municipal',
  },
  {
    id: 'step-3-safety-restoration',
    step: 3,
    title: 'Check safety barriers & post-work restoration records',
    detail:
      'Observe barriers, warning lighting, temporary patches, and completion certificates from a safe distance. Utility work completion does not replace signed road restoration.',
    authorityTier: 'district',
  },
  {
    id: 'step-4-evidence-summary',
    step: 4,
    title: 'Prepare private evidence & review editable summary',
    detail:
      'Strip image EXIF metadata locally, remove personal identifiers (names, phones, Aadhaar, faces), edit the neutral observation summary, and confirm review before exporting.',
    authorityTier: 'institutional',
  },
  {
    id: 'step-5-submit-followup',
    step: 5,
    title: 'Submit directly on official portal & track receipt',
    detail:
      'Civic Help Setu never files complaints automatically. Open the linked .gov.in/.nic.in destination to submit, save your official grievance receipt privately, and appeal discrepancies if needed.',
    authorityTier: 'state',
  },
]);

export const PRIVACY_AND_BOUNDARY_NOTICES = Object.freeze({
  noAutoSubmit:
    'Civic Help Setu never submits government applications, road-cut complaints, or RTI requests on your behalf. Final submission happens only when you visit the linked official authority destination.',
  observationsNotFindings:
    'Entries logged here are unverified resident observations — not statutory inspection findings, permit determinations, penalties, or proof of violation.',
  piiMinimization:
    'Do not enter Aadhaar numbers, personal names, phone numbers, emails, house addresses, passwords, OTPs, or payment details. Keep references to public permit/work-order IDs only.',
  evidenceRetention:
    'Selected photos and PDFs stay in your browser memory only and are never uploaded to servers or saved in browser storage. Raster images are redrawn via canvas to strip EXIF/GPS metadata where supported; faces, number plates, and street signs in visible pixels and PDF internal properties remain unless manually redacted.',
  unofficialTranslation:
    'Multilingual labels and plain-language explanations are unofficial convenience aids. Always rely on the original government text on the official portal for legal or procedural requirements.',
});

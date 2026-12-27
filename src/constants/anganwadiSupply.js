/**
 * Versioned constants, enumerations, freshness policies, and privacy boundaries
 * for the Anganwadi Service Delivery and Nutrition Supply Monitoring Navigator
 * (#4288, building on #4308 / #1438).
 *
 * Shared between browser components and the serverless API handler (Node ESM safe).
 */

export const ANGANWADI_SUPPLY_SCHEMA_VERSION = '1.0.0';
export const ANGANWADI_DRAFT_SCHEMA_VERSION = 1;
export const ANGANWADI_API_BASE = '/api/anganwadi-supply-monitor';
export const ANGANWADI_STORAGE_KEY = 'chs_anganwadi_supply_v1';

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'institutional',
]);

export const AUTHORITY_LEVEL_LABELS = Object.freeze({
  central: 'Central government / statutory portal',
  state: 'State / UT WCD & ICDS department',
  district: 'District / block supervisory office (CDPO / DPO / DGRO)',
  municipal: 'Municipal ward / Gram Panchayat / VHSNC',
  institutional: 'Anganwadi Centre (AWC) / health sub-centre',
});

export const RECORD_CATEGORIES = Object.freeze([
  'statutory_framework',
  'supplementary_nutrition',
  'growth_monitoring_poshan',
  'vhsnd_health_convergence',
  'state_grievance_portal',
  'helpline_directory',
  'cdpo_dpo_redressal',
  'panchayat_ward_vigilance',
  'awc_centre_duty',
  'public_grievance_portal',
  'rti_records',
  'child_rights_boundary',
]);

export const RECORD_CATEGORY_LABELS = Object.freeze({
  statutory_framework: 'Mission Saksham Anganwadi & NFSA framework',
  supplementary_nutrition: 'Supplementary Nutrition (THR / Hot Cooked Meal)',
  growth_monitoring_poshan: 'Poshan Tracker & growth-monitoring boundary',
  vhsnd_health_convergence: 'VHSND / immunisation & health convergence',
  state_grievance_portal: 'State / UT WCD or public grievance portal',
  helpline_directory: 'State / national helpline reference',
  cdpo_dpo_redressal: 'Supervisor / CDPO / DPO / DGRO escalation',
  panchayat_ward_vigilance: 'Gram Panchayat / Ward VHSNC / MAS oversight',
  awc_centre_duty: 'Anganwadi centre notice board & schedule duty',
  public_grievance_portal: 'Central public grievance portal (CPGRAMS)',
  rti_records: 'RTI / stock & attendance register boundary',
  child_rights_boundary: 'Scope boundary (child protection / NCPCR)',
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
  partial: 'Partial data — verify locally',
  conflicting: 'Conflicting / overlapping channel notice',
  unverified: 'Unverified — needs review',
  unsupported: 'Outside routine supply scope',
  missing: 'Local directory data missing',
  retired: 'Retired record',
});

export const FRESHNESS_TIERS = Object.freeze([
  'portal_helpline',
  'state_grievance_portal',
  'vhsnd_convergence',
  'statutory_rules',
]);

/**
 * Configurable maximum age (in days) before a source record is flagged stale
 * and blocked from being presented as a current verified fact.
 */
export const FRESHNESS_MAX_AGE_DAYS = Object.freeze({
  portal_helpline: 30,
  state_grievance_portal: 60,
  vhsnd_convergence: 90,
  statutory_rules: 180,
});

export const ANGANWADI_ISSUE_TYPES = Object.freeze([
  'not_selected',
  'thr_shortfall_or_disruption',
  'hot_cooked_meal_gap',
  'centre_closure_or_staff_absence',
  'growth_monitoring_scale_fault',
  'vhsnd_immunisation_referral_gap',
  'ecce_preschool_disruption',
  'drinking_water_or_toilet_deficit',
  'informal_fee_or_refusal',
  'request_stock_or_attendance_records',
  'grievance_acknowledgement_or_response',
]);

export const ANGANWADI_ISSUE_LABELS = Object.freeze({
  not_selected: 'Select a service or supply concern',
  thr_shortfall_or_disruption: 'Take-Home Ration (THR) disrupted or quantity gap observed',
  hot_cooked_meal_gap: 'Hot Cooked Meal (HCM) irregular or menu notice unavailable',
  centre_closure_or_staff_absence: 'Centre closed during scheduled hours / staffing disruption',
  growth_monitoring_scale_fault: 'Growth-monitoring equipment (weighing scale / stadiometer) unavailable',
  vhsnd_immunisation_referral_gap: 'VHSND nutrition-day / immunisation / health referral disrupted',
  ecce_preschool_disruption: 'Early Childhood Care & Education (ECCE / preschool) session gap',
  drinking_water_or_toilet_deficit: 'Potable water or child-friendly toilet unusable',
  informal_fee_or_refusal: 'Informal fee asked or service access refused',
  request_stock_or_attendance_records: 'Seek stock, distribution, or attendance records (RTI)',
  grievance_acknowledgement_or_response: 'Organize an acknowledgement, notice, or follow-up response',
});

export const BENEFICIARY_GROUPS = Object.freeze([
  'unsure',
  'pregnant_or_lactating',
  'child_6m_3y',
  'child_3y_6y',
  'community_facility_wide',
]);

export const BENEFICIARY_GROUP_LABELS = Object.freeze({
  unsure: 'General / confirm applicable category with centre',
  pregnant_or_lactating: 'Pregnant woman or lactating mother (THR & counselling)',
  child_6m_3y: 'Child aged 6 months to 3 years (THR & growth monitoring)',
  child_3y_6y: 'Child aged 3 to 6 years (Hot Cooked Meal & ECCE)',
  community_facility_wide: 'Whole centre / WASH / VHSND facility observation',
});

export const SCHEDULE_OBSERVATION_SOURCES = Object.freeze([
  'not_checked',
  'centre_notice_board',
  'anganwadi_worker_statement',
  'community_observation',
  'conflicting_notices',
]);

export const SCHEDULE_OBSERVATION_SOURCE_LABELS = Object.freeze({
  not_checked: 'Not checked against centre notice yet',
  centre_notice_board: 'Dated notice or menu board at the Anganwadi centre',
  anganwadi_worker_statement: 'Verbal schedule update at centre (verify with office)',
  community_observation: 'Neighbourhood / parent group observation (unverified)',
  conflicting_notices: 'Conflicting dates or notices observed',
});

export const CENTRE_SERVICE_STATUS_OPTIONS = Object.freeze([
  'unknown',
  'available_as_scheduled',
  'partial_or_reduced',
  'unavailable',
  'centre_closed',
  'rescheduled',
]);

export const CENTRE_SERVICE_STATUS_LABELS = Object.freeze({
  unknown: 'Unknown / not observed',
  available_as_scheduled: 'Observed as scheduled',
  partial_or_reduced: 'Partial quantity or reduced service observed',
  unavailable: 'Service or stock unavailable on visit',
  centre_closed: 'Centre found closed during visit',
  rescheduled: 'Rescheduled / alternate date stated',
});

export const ANGANWADI_PROCESS_STAGES = Object.freeze([
  'centre_visit_noted',
  'worker_enquiry_noted',
  'supervisor_or_cdpo_contacted',
  'external_grievance_submitted',
  'acknowledgement_recorded',
  'inspection_or_notice_noted',
  'response_recorded',
  'follow_up_or_escalation_prepared',
]);

export const ANGANWADI_PROCESS_STAGE_LABELS = Object.freeze({
  centre_visit_noted: 'Centre visit / facility check noted',
  worker_enquiry_noted: 'Enquiry with centre worker noted',
  supervisor_or_cdpo_contacted: 'Sector supervisor / CDPO contacted',
  external_grievance_submitted: 'User recorded an external portal/helpline submission',
  acknowledgement_recorded: 'User recorded an acknowledgement or ticket date',
  inspection_or_notice_noted: 'Inspection or centre notice update noted',
  response_recorded: 'User recorded an authority response',
  follow_up_or_escalation_prepared: 'Follow-up or higher-tier escalation prepared',
});

export const ANGANWADI_PROCESS_ACTORS = Object.freeze([
  'community_member_note',
  'anganwadi_centre',
  'health_subcentre_anm_asha',
  'gram_panchayat_or_vhsnc',
  'sector_supervisor_mukhya_sevika',
  'block_cdpo_office',
  'district_dpo_or_dgro',
  'state_wcd_icds_portal',
  'central_portal_cpgrams_rti',
]);

export const ANGANWADI_PROCESS_ACTOR_LABELS = Object.freeze({
  community_member_note: 'Resident / caregiver note (non-identifying)',
  anganwadi_centre: 'Anganwadi Centre (AWC)',
  health_subcentre_anm_asha: 'Public health team (ANM / ASHA / Sub-centre)',
  gram_panchayat_or_vhsnc: 'Gram Panchayat / Ward VHSNC / MAS',
  sector_supervisor_mukhya_sevika: 'Sector Supervisor (Mukhya Sevika)',
  block_cdpo_office: 'Block CDPO Office',
  district_dpo_or_dgro: 'District Programme Officer (DPO) / DGRO',
  state_wcd_icds_portal: 'State WCD / ICDS or Grievance Portal',
  central_portal_cpgrams_rti: 'Central Portal (CPGRAMS / RTI Online)',
});

export const ANGANWADI_PROCESS_EVENT_LIMITS = Object.freeze({
  maxEntries: 100,
  maxNoteCharacters: 300,
});

export const EVIDENCE_POLICY = Object.freeze({
  maxFilesPerDraft: 5,
  maxFileBytes: 5 * 1024 * 1024, // 5 MB
  maxImageDimensionPx: 4096,
  allowedMimeTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  allowedExtensions: Object.freeze(['.jpg', '.jpeg', '.png', '.webp', '.pdf']),
});

export const DEFAULT_CHECKLIST_TEMPLATE = Object.freeze([
  { id: 'awc-chk-coverage', group: 'Discovery', label: 'Confirm which Anganwadi centre serves the locality/ward (using the coverage guide or CDPO office)' },
  { id: 'awc-chk-schedule', group: 'Observation', label: 'Compare the date against the centre’s posted THR/HCM/ECCE or VHSND schedule' },
  { id: 'awc-chk-redaction', group: 'Privacy', label: 'Remove all child names, mother names, Aadhaar digits, phone numbers, faces, and health records' },
  { id: 'awc-chk-evidence', group: 'Evidence', label: 'Preserve dated notice or redacted package/facility evidence privately on your device' },
  { id: 'awc-chk-channel', group: 'Routing', label: 'Verify the current Sector/CDPO/State WCD grievance channel on the official portal before submitting' },
  { id: 'awc-chk-ack', group: 'Follow-up', label: 'Record the external complaint reference number privately after submitting on the official portal' },
]);

export const CORRECTION_REASONS = Object.freeze([
  'broken_official_link',
  'stale_or_changed_portal',
  'wrong_jurisdiction_mapping',
  'conflicting_helpline_or_rule',
  'missing_state_portal',
  'automated_classification_appeal',
]);

export const CORRECTION_REASON_LABELS = Object.freeze({
  broken_official_link: 'Broken or unreachable official URL',
  stale_or_changed_portal: 'Portal URL, helpline, or procedure has changed',
  wrong_jurisdiction_mapping: 'Wrong jurisdiction tier or authority mapping',
  conflicting_helpline_or_rule: 'Conflicting guidance across official sources',
  missing_state_portal: 'Request addition of an official State/UT WCD portal',
  automated_classification_appeal: 'Appeal an automated observation or routing suggestion',
});

export const SUBMISSION_KINDS = Object.freeze([
  'source_correction',
  'classification_appeal',
]);

export const SUBMISSION_KIND_LABELS = Object.freeze({
  source_correction: 'Source record error / outdated link',
  classification_appeal: 'Appeal automated observation or authority routing',
});

export const APPEAL_TARGETS = Object.freeze([
  'service_observation_summary',
  'authority_route_mapping',
  'stale_or_status_badge',
]);

export const APPEAL_TARGET_LABELS = Object.freeze({
  service_observation_summary: 'Reported observation framing or caveats',
  authority_route_mapping: 'Mapped institutional/municipal/state/district/central step',
  stale_or_status_badge: 'Source freshness or verification status badge',
});

export const REVIEW_ACTIONS = Object.freeze([
  'approve',
  'correct',
  'retire',
  'reopen',
]);

export const REVIEW_ACTION_LABELS = Object.freeze({
  approve: 'Approve / mark verified now',
  correct: 'Flag needs correction / update fields',
  retire: 'Retire outdated destination',
  reopen: 'Reopen as unverified for re-check',
});

export const CORRECTION_RESOLUTIONS = Object.freeze([
  'resolved',
  'dismissed',
  'escalated',
]);

export const CORRECTION_RESOLUTION_LABELS = Object.freeze({
  resolved: 'Resolved (catalog updated or explanation verified)',
  dismissed: 'Dismissed (does not establish source error)',
  escalated: 'Escalated to state/domain maintainer',
});

export const SORT_OPTIONS = Object.freeze([
  'relevance',
  'authority_asc',
  'last_verified_desc',
  'title_asc',
  'id_asc',
]);

export const SORT_OPTION_LABELS = Object.freeze({
  relevance: 'Relevance score, then authority tier & ID',
  authority_asc: 'Authority tier (Central → Institutional), then ID',
  last_verified_desc: 'Most recently verified date, then ID',
  title_asc: 'Title (A–Z), then ID',
  id_asc: 'Record identifier (A–Z)',
});

export const USER_JOURNEY_STEPS = Object.freeze([
  {
    step: 1,
    title: 'Discover & Check Local Services',
    summary: 'Review core Anganwadi entitlements, check the Anganwadi calendar, and record only non-identifying service/facility gaps.',
  },
  {
    step: 2,
    title: 'Map Responsible Jurisdictions',
    summary: 'See how Institutional (AWC), Municipal (Gram Panchayat/VHSNC), State (WCD/ICDS), District (CDPO/DPO), and Central portals divide responsibility.',
  },
  {
    step: 3,
    title: 'Prepare Private Evidence & History',
    summary: 'Validate uploads locally (JPEG/PNG/WebP/PDF), strip image EXIF metadata, track dated follow-ups, and keep all drafts private on your device.',
  },
  {
    step: 4,
    title: 'Review, Export & Appeal',
    summary: 'Edit your summary, confirm privacy & non-submission notices, export with full source citations, and report errors or appeal automated routing.',
  },
]);

export const PRIVACY_AND_BOUNDARY_NOTICES = Object.freeze({
  nonSubmission:
    'Civic Help Setu does NOT submit complaints or service requests to any Anganwadi office, CDPO, or government portal. You must open the verified official destination yourself.',
  neutralObservation:
    'Any summary generated here records a user-reported observation only — it is NOT an independently verified finding, audit conclusion, or eligibility determination.',
  noSensitiveData:
    'Zero child-health or personal data: NEVER enter child names, mother names, Aadhaar numbers, phone numbers, home addresses, growth/MUAC metrics, passwords, or OTPs.',
  evidenceRetention:
    'Private by default: Uploaded files stay strictly in browser memory for local validation and preview; raw file bytes are never uploaded to Civic Help Setu servers or saved in localStorage.',
  evidenceExposure:
    'Metadata & remaining exposure: JPEG/PNG/WebP uploads are redrawn on a local canvas where supported to strip EXIF/GPS tags, but visible pixels (faces, ration/centre boards, QR codes, labels) remain visible. PDF internal metadata cannot be stripped in-browser.',
  externalLinks:
    'External links below open outside Civic Help Setu in a new tab. Always confirm current portal instructions, deadlines, and local contacts directly with the authority.',
  eligibilityBoundary:
    'Search ranking shows matching public references by keyword and authority order — it does NOT decide household eligibility, entitlement quantities, or complaint outcomes.',
});

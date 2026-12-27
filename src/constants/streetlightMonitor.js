/**
 * Shared constants, enumerations, schema versions, freshness tiers, and privacy
 * policies for the Streetlight Failure Mapping and Repair Service-Level Monitor (#4294).
 */

export const STREETLIGHT_MONITOR_SCHEMA_VERSION = '2.0.0';
export const STREETLIGHT_DRAFT_SCHEMA_VERSION = 2;
export const STREETLIGHT_STORAGE_KEY = 'chs_streetlight_monitor_v1';
export const STREETLIGHT_API_BASE = '/api/streetlight-repair-monitor';
export const DEFAULT_REFERENCE_DATE = '2026-12-27';

export const AUTHORITY_LEVELS = Object.freeze([
  'municipal',
  'institutional',
  'district',
  'state',
  'central',
]);

export const AUTHORITY_LEVEL_LABELS = Object.freeze({
  municipal: 'Municipal / Urban Local Body (ULB)',
  institutional: 'Institutional / Campus / Highway Operator',
  district: 'District Administration / Road Safety & Coordination',
  state: 'State / UT Urban Development & Grievance Portal',
  central: 'Central Ministries / CPGRAMS / RTI Online',
});

export const AUTHORITY_LEVEL_SCOPE_NOTES = Object.freeze({
  municipal: 'Primary responsibility for local ward streetlighting, pole repair, feeder maintenance, and municipal grievance tracking.',
  institutional: 'Applies to national highways, rail/metro corridors, ports, campuses, industrial estates, and private residential layouts.',
  district: 'District Collector / District Road Safety coordination when outages cross municipal boundaries or involve inter-agency roads.',
  state: 'State municipal administration directorates, state power/DISCOM oversight, and state integrated grievance portals.',
  central: 'National urban/power policy frameworks (MoHUA, Ministry of Power), highway policy (MoRTH/NHAI), CPGRAMS, and Central RTI.',
});

export const STREETLIGHT_ISSUE_TYPES = Object.freeze([
  'broken_streetlight',
  'dark_stretch',
  'repeat_outage',
  'accessibility_concern',
  'flickering_or_dim',
  'pole_or_wiring_hazard',
  'repair_verification',
  'escalation_or_rti',
]);

export const STREETLIGHT_ISSUE_LABELS = Object.freeze({
  broken_streetlight: 'Broken or non-burning streetlight pole',
  dark_stretch: 'Dark road stretch (multiple adjacent lights out)',
  repeat_outage: 'Repeat outage after closure or reported repair',
  accessibility_concern: 'Accessibility concern (crossing, tactile path, ramp, bus stop)',
  flickering_or_dim: 'Flickering, dim, or intermittent luminaire',
  pole_or_wiring_hazard: 'Damaged pole or exposed electrical wiring (safety hazard)',
  repair_verification: 'Verify municipal repair update vs night-time observation',
  escalation_or_rti: 'Overdue service-level follow-up, escalation, or public records',
});

export const SITE_OWNERSHIP_OPTIONS = Object.freeze([
  'municipal_street',
  'highway_arterial',
  'campus_or_estate',
  'unknown_ownership',
]);

export const SITE_OWNERSHIP_LABELS = Object.freeze({
  municipal_street: 'Municipal street / ward lane',
  highway_arterial: 'National/State highway, flyover, or metro corridor',
  campus_or_estate: 'Campus, railway/port premises, industrial estate, or private layout',
  unknown_ownership: 'Road/asset ownership not yet confirmed',
});

export const ACCESSIBILITY_CONCERNS = Object.freeze([
  'none',
  'crossing_visibility',
  'step_free_route',
  'bus_stop_access',
  'tactile_path',
  'school_hospital_entrance',
  'underpass_subway',
]);

export const ACCESSIBILITY_CONCERN_LABELS = Object.freeze({
  none: 'Not recorded',
  crossing_visibility: 'Pedestrian crossing visibility',
  step_free_route: 'Step-free / footpath route',
  bus_stop_access: 'Bus stop or transit boarding access',
  tactile_path: 'Tactile paving / visual-guidance path',
  school_hospital_entrance: 'School, clinic, or hospital entrance / ramp',
  underpass_subway: 'Underpass or pedestrian subway lighting',
});

export const WARD_GRID_CELLS = Object.freeze([
  'NW',
  'N',
  'NE',
  'W',
  'Centre',
  'E',
  'SW',
  'S',
  'SE',
]);

export const TIMELINE_EVENT_KINDS = Object.freeze([
  'outage_observed',
  'complaint_lodged',
  'repair_reported',
  'official_repair_record_checked',
  'lighting_observed_working',
]);

export const TIMELINE_EVENT_LABELS = Object.freeze({
  outage_observed: 'Outage observed (unverified resident observation)',
  complaint_lodged: 'Complaint lodged with authority (receipt recorded)',
  repair_reported: 'Repair reported / work order update noted (unverified)',
  official_repair_record_checked: 'Official municipal repair record checked',
  lighting_observed_working: 'Lighting observed working (resident observation)',
});

export const EVIDENCE_ITEM_TYPES = Object.freeze([
  'none',
  'dated_note',
  'redacted_photo',
  'complaint_receipt',
  'municipal_status_record',
  'signed_repair_update',
]);

export const EVIDENCE_ITEM_LABELS = Object.freeze({
  none: 'No evidence recorded',
  dated_note: 'Dated observation note',
  redacted_photo: 'Redacted / metadata-stripped photo',
  complaint_receipt: 'Complaint acknowledgement / receipt reference',
  municipal_status_record: 'Official municipal status record',
  signed_repair_update: 'Signed official repair update',
});

export const RECORD_CATEGORIES = Object.freeze([
  'service_level_charter',
  'grievance_portal',
  'follow_up_tracking',
  'state_escalation',
  'district_coordination',
  'highway_institutional',
  'statutory_framework',
  'rti_records',
]);

export const RECORD_CATEGORY_LABELS = Object.freeze({
  service_level_charter: 'Service-Level Targets & Directives',
  grievance_portal: 'Official Complaint Registration',
  follow_up_tracking: 'Complaint Status & Follow-Up',
  state_escalation: 'State / UT Grievance Portal',
  district_coordination: 'District & Inter-Agency Coordination',
  highway_institutional: 'Highway / Institutional Lighting Boundaries',
  statutory_framework: 'National Policy & Regulatory Frameworks',
  rti_records: 'Public Records & RTI Channels',
});

export const FRESHNESS_TIERS = Object.freeze({
  live_outage_notice: {
    id: 'live_outage_notice',
    label: 'High volatility (live outage / feeder notice)',
    defaultDays: 7,
  },
  portal_helpline: {
    id: 'portal_helpline',
    label: 'Portal & helpline endpoints',
    defaultDays: 30,
  },
  repair_sla_circular: {
    id: 'repair_sla_circular',
    label: 'Repair SLA & citizen charter references',
    defaultDays: 30,
  },
  municipal_directory: {
    id: 'municipal_directory',
    label: 'Municipal grievance & tracking directories',
    defaultDays: 45,
  },
  statutory_framework: {
    id: 'statutory_framework',
    label: 'National frameworks, highways & RTI boundaries',
    defaultDays: 90,
  },
});

export const VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'partial',
  'conflicting',
  'missing',
  'unsupported',
  'unverified',
]);

export const VERIFICATION_STATUS_LABELS = Object.freeze({
  verified: 'Verified public source',
  partial: 'Partial coverage — confirm missing details with authority',
  conflicting: 'Conflicting / overlapping jurisdiction — verify agency',
  missing: 'Unavailable / missing local data',
  unsupported: 'Unsupported for municipal filing — confirm operator',
  unverified: 'Unverified / pending confirmation',
});

export const MODERATION_STATES = Object.freeze([
  'approved',
  'pending',
  'revise',
  'rejected',
  'retired',
]);

export const MODERATION_STATE_LABELS = Object.freeze({
  approved: 'Approved by maintainer',
  pending: 'Disputed — maintainer review pending',
  revise: 'Correction required',
  rejected: 'Dispute reviewed and rejected',
  retired: 'Retired — no longer active',
});

export const REVIEW_ACTIONS = Object.freeze([
  'approve',
  'revise',
  'reject',
  'retire',
  'reopen',
]);

export const CORRECTION_REASONS = Object.freeze([
  'broken_link',
  'conflicting_information',
  'wrong_jurisdiction',
  'outdated_guidance',
  'missing_authority',
  'classification_dispute',
  'sla_target_dispute',
]);

export const CORRECTION_REASON_LABELS = Object.freeze({
  broken_link: 'Broken or changed official URL',
  conflicting_information: 'Conflicting rules or overlapping jurisdiction',
  wrong_jurisdiction: 'Wrong authority or state/municipal scope',
  outdated_guidance: 'Outdated repair target, procedure, or helpline',
  missing_authority: 'Missing local authority or district portal',
  classification_dispute: 'Automated classification appeal (repeat outage / SLA / routing)',
  sla_target_dispute: 'Repair service-level target or applicability dispute',
});

export const APPEAL_TARGETS = Object.freeze([
  'source_record',
  'repeat_outage_flag',
  'sla_clock_evaluation',
  'jurisdiction_routing',
  'conflict_detection',
]);

export const APPEAL_TARGET_LABELS = Object.freeze({
  source_record: 'Published source record or citation',
  repeat_outage_flag: 'Automated repeat-outage classification',
  sla_clock_evaluation: 'Automated repair interval / SLA evaluation',
  jurisdiction_routing: 'Automated 5-tier jurisdiction mapping',
  conflict_detection: 'Same-time observation conflict flag',
});

export const SORT_OPTIONS = Object.freeze([
  'relevance',
  'authority_tier',
  'freshness',
  'id_asc',
]);

export const SORT_OPTION_LABELS = Object.freeze({
  relevance: 'Match score + authority order (deterministic)',
  authority_tier: 'Authority level (Municipal -> Central)',
  freshness: 'Fresh verified sources first',
  id_asc: 'Stable source ID (A-Z)',
});

export const USER_JOURNEY_STEPS = Object.freeze([
  {
    step: 1,
    id: 'discover',
    title: 'Discover & Map Jurisdiction',
    summary: 'Select your state/city, issue type, and road ownership to see which Central, State, District, Municipal, or Institutional authority applies.',
  },
  {
    step: 2,
    id: 'verify',
    title: 'Check Official Sources & Freshness',
    summary: 'Inspect verified official links, review freshness dates, and distinguish official rules from tips, community notes, and maintainer caveats.',
  },
  {
    step: 3,
    id: 'prepare',
    title: 'Map Ward Cells & Prepare Evidence Privately',
    summary: 'Log outages, dark stretches, accessibility concerns, and official repair updates on your device with metadata-stripped photo checks.',
  },
  {
    step: 4,
    id: 'submit_followup',
    title: 'Review Summary & Submit Externally',
    summary: 'Edit and review your structured summary before copying, printing, or opening the official destination outside Civic Help Setu.',
  },
]);

export const EVIDENCE_POLICY = Object.freeze({
  maxFileSizeBytes: 2 * 1024 * 1024,
  maxFilesPerCase: 4,
  maxImageDimensionPx: 3000,
  allowedMimeTypes: Object.freeze([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ]),
  allowedExtensions: Object.freeze(['.jpg', '.jpeg', '.png', '.webp', '.pdf']),
});

export const PRIVACY_AND_BOUNDARY_NOTICES = Object.freeze({
  noSubmissionClaim:
    'Civic Help Setu does NOT submit complaints or appeals to any municipal corporation, DISCOM, or government portal on your behalf. Always open the official destination directly for filing and tracking.',
  privateByDefault:
    'Your ward cells, timeline events, private notes, and evidence files stay private on your device by default and are never published in public views.',
  retentionAndSharing:
    'Local drafts are saved per user/guest in browser storage only when you keep local draft persistence enabled, and can be exported or purged at any time. Uploaded image previews stay in page memory only and are never sent to any server API.',
  metadataResidualRisk:
    'Raster images (JPEG, PNG, WebP) are re-encoded / stripped of EXIF, GPS, XMP, IPTC, and text chunks locally where feasible. Visible faces, vehicle plates, house numbers, or embedded PDF metadata remain visible — crop or redact before attaching.',
  dataMinimisation:
    'Never enter Aadhaar numbers, passwords, OTPs, payment credentials, full names, phone numbers, or exact house addresses.',
});

export const DEFAULT_CHECKLIST_TEMPLATE = Object.freeze([
  {
    id: 'chk-safe-distance',
    group: 'Safety & Observation',
    label: 'Observed from a safe public spot without entering traffic or touching damaged poles/wires',
    required: true,
  },
  {
    id: 'chk-ownership',
    group: 'Jurisdiction Check',
    label: 'Confirmed whether the light belongs to the municipality, highway authority, or campus/private operator',
    required: true,
  },
  {
    id: 'chk-ward-cell',
    group: 'Location & Accessibility',
    label: 'Recorded public ward code, approximate stretch/landmark, and any pedestrian accessibility impact',
    required: true,
  },
  {
    id: 'chk-redact-evidence',
    group: 'Privacy & Evidence',
    label: 'Cropped/redacted personal faces, plates, and house numbers from any optional evidence image',
    required: false,
  },
  {
    id: 'chk-receipt-retained',
    group: 'Submission & Tracking',
    label: 'Submitted directly on the official authority portal/helpline and recorded receipt timestamp privately',
    required: true,
  },
  {
    id: 'chk-post-repair-night',
    group: 'Follow-Up Verification',
    label: 'Checked lighting after dusk separately from any municipal closure message to spot repeat outages',
    required: false,
  },
]);

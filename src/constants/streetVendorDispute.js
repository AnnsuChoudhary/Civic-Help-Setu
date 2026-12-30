/**
 * Versioned constants, enumerations, freshness policies, state/local variation
 * schemas, and privacy/non-adjudication boundaries for the Street Vendor
 * Certificate, Vending Zone and Survey Record Dispute Planner (#4334).
 *
 * Shared symmetrically by the React workspace and the Vercel serverless API
 * handler (plain Node ESM compatible).
 */

export const VENDOR_DISPUTE_SCHEMA_VERSION = '1.0.0';
export const VENDOR_DISPUTE_DRAFT_SCHEMA_VERSION = 1;
export const VENDOR_DISPUTE_API_BASE = '/api/street-vendor-dispute-planner';
export const VENDOR_DISPUTE_STORAGE_KEY = 'chs_street_vendor_dispute_planner_v1';

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'tvc',
]);

export const AUTHORITY_LEVEL_LABELS = Object.freeze({
  central: 'Central Government / Street Vendors Act, 2014 & MoHUA',
  state: 'State / UT Urban Development Department & Grievance Portal',
  district: 'District Magistrate / Grievance Redressal Committee (GRC) & DLSA',
  municipal: 'Urban Local Body (Municipal Corporation / Council / Nagar Palika)',
  tvc: 'Town Vending Committee (TVC) & Special Land-Owning Authority Boundary',
});

export const RECORD_CATEGORIES = Object.freeze([
  'survey_record_access',
  'certificate_of_vending',
  'vending_zone_demarcation',
  'relocation_and_eviction_notice',
  'goods_seizure_receipt',
  'tvc_committee_process',
  'grc_and_appeal_route',
  'scheme_scope_boundary',
  'land_owning_jurisdiction_boundary',
]);

export const RECORD_CATEGORY_LABELS = Object.freeze({
  survey_record_access: 'TVC survey roll, omission & correction records',
  certificate_of_vending: 'Certificate of Vending (CoV) issuance, category & renewal',
  vending_zone_demarcation: 'Vending zone, restriction-free & no-vending demarcation',
  relocation_and_eviction_notice: 'Written relocation, eviction & natural-market notices',
  goods_seizure_receipt: 'Goods seizure inventory memo & perishable release rules',
  tvc_committee_process: 'Town Vending Committee composition, minutes & ward desks',
  grc_and_appeal_route: 'Grievance Redressal Committee (GRC) & Municipal appeals',
  scheme_scope_boundary: 'PM SVANidhi & RTI scope boundaries (separate from CoV)',
  land_owning_jurisdiction_boundary: 'Special land-owning zones (Railways, Cantonment, Metro, Port)',
});

export const VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'partial',
  'conflicting',
  'uncertain',
  'unverified',
  'missing',
  'unsupported',
  'retired',
]);

export const VERIFICATION_STATUS_LABELS = Object.freeze({
  verified: 'Verified official reference',
  partial: 'Partial coverage — confirm local ULB / ward notice',
  conflicting: 'Conflicting / split boundary — verify custodian directly',
  uncertain: 'Uncertain / pending update — confirm latest municipal gazette',
  unverified: 'Unverified — awaiting maintainer verification',
  missing: 'Local directory unavailable — not fabricated here',
  unsupported: 'Outside official CoV / municipal TVC scope',
  retired: 'Retired / superseded record',
});

export const FRESHNESS_TIERS = Object.freeze([
  'tvc_notice_and_survey_roll',
  'municipal_portal_and_helpline',
  'grc_and_appeal_channel',
  'state_vending_scheme',
  'central_statutory_framework',
]);

/**
 * Configurable maximum review intervals (in days) by information volatility.
 * Any record exceeding its threshold is marked stale and prevented from being
 * displayed as confirmed current information.
 */
export const FRESHNESS_MAX_AGE_DAYS = Object.freeze({
  tvc_notice_and_survey_roll: 30,
  municipal_portal_and_helpline: 30,
  grc_and_appeal_channel: 60,
  state_vending_scheme: 90,
  central_statutory_framework: 180,
});

export const FRESHNESS_TIER_LABELS = Object.freeze({
  tvc_notice_and_survey_roll: 'TVC survey lists & ward notices (30-day review)',
  municipal_portal_and_helpline: 'ULB vending portals & helplines (30-day review)',
  grc_and_appeal_channel: 'GRC & appellate channels (60-day review)',
  state_vending_scheme: 'State/UT vending rules & schemes (90-day review)',
  central_statutory_framework: 'Central Act & MoHUA frameworks (180-day review)',
});

export const DISPUTE_ISSUE_TYPES = Object.freeze([
  'not_selected',
  'survey_omission_or_error',
  'cov_issuance_or_category',
  'cov_renewal_or_fee',
  'vending_zone_reclassification',
  'relocation_or_eviction_notice',
  'goods_seizure_receipt',
  'svanidhi_vs_cov_confusion',
]);

export const DISPUTE_ISSUE_LABELS = Object.freeze({
  not_selected: 'Select the primary dispute or record check',
  survey_omission_or_error: 'Left out of TVC survey or error in published survey roll',
  cov_issuance_or_category: 'Certificate of Vending (CoV) delay, pending status, or wrong category',
  cov_renewal_or_fee: 'Certificate renewal notice, validity, or municipal fee dispute',
  vending_zone_reclassification: 'Vending zone boundary change, restricted hours, or no-vending notice',
  relocation_or_eviction_notice: 'Relocation or eviction notice / natural-market displacement check',
  goods_seizure_receipt: 'Goods or cart seizure without signed inventory memo / fee dispute',
  svanidhi_vs_cov_confusion: 'PM SVANidhi LoR / loan document vs statutory Certificate of Vending',
});

export const VENDOR_CATEGORIES = Object.freeze([
  'not_recorded',
  'stationary',
  'mobile',
  'peripatetic_weekly_haat',
  'survey_slip_only',
]);

export const VENDOR_CATEGORY_LABELS = Object.freeze({
  not_recorded: 'Not recorded',
  stationary: 'Stationary vendor (fixed pitch / stall)',
  mobile: 'Mobile vendor (push cart / cycle / foot)',
  peripatetic_weekly_haat: 'Peripatetic / weekly haat / seasonal market vendor',
  survey_slip_only: 'Survey acknowledgement / token only (no CoV issued yet)',
});

export const VENDING_ZONE_CLASSIFICATIONS = Object.freeze([
  'unknown',
  'restriction_free',
  'restricted_time_band',
  'no_vending_notified',
  'natural_market',
  'special_land_agency',
]);

export const VENDING_ZONE_LABELS = Object.freeze({
  unknown: 'Unknown — confirm published TVC vending plan',
  restriction_free: 'Restriction-free vending zone',
  restricted_time_band: 'Restricted / time-band vending zone',
  no_vending_notified: 'Notified no-vending zone',
  natural_market: 'Traditional / natural market or weekly haat',
  special_land_agency: 'Railways, Cantonment, Metro, Port, or private campus boundary',
});

export const LOCAL_BODY_OPTIONS = Object.freeze([
  'unknown',
  'municipal_corporation',
  'ndmc_or_cantonment',
  'municipality_nagar_palika',
  'town_panchayat',
  'special_land_authority',
]);

export const LOCAL_BODY_LABELS = Object.freeze({
  unknown: 'Unknown — verify issuing municipal body on notice or stall receipt',
  municipal_corporation: 'Municipal Corporation / Mahanagar Palika (e.g., MCD, BMC, GCC, BBMP)',
  ndmc_or_cantonment: 'NDMC / Cantonment Board / Special Urban Council',
  municipality_nagar_palika: 'Municipal Council / Nagar Palika Parishad',
  town_panchayat: 'Nagar Panchayat / Town Vending Authority',
  special_land_authority: 'Railway / Metro / Port / Airport / Institutional Estate Authority',
});

export const SURVEY_RECORD_STATES = Object.freeze([
  'unknown',
  'included_accurate',
  'included_with_errors',
  'omitted_from_published_list',
  'survey_not_yet_conducted',
  'acknowledgement_held_no_list',
]);

export const SURVEY_RECORD_STATE_LABELS = Object.freeze({
  unknown: 'Not checked yet',
  included_accurate: 'Found in published survey list with matching details',
  included_with_errors: 'Found in survey list, but name/zone/category differs',
  omitted_from_published_list: 'Enumerated or vending locally, but omitted from published list',
  survey_not_yet_conducted: 'No ward/zone TVC survey list published yet',
  acknowledgement_held_no_list: 'Hold survey slip/receipt, awaiting final published roll',
});

export const NOTICE_STATUS_OPTIONS = Object.freeze([
  'none_received',
  'written_tvc_notice_30_plus_days',
  'written_notice_under_30_days_or_undated',
  'verbal_warning_no_written_notice',
  'seizure_without_inventory_memo',
  'seizure_with_signed_memo',
]);

export const NOTICE_STATUS_LABELS = Object.freeze({
  none_received: 'No eviction/relocation/seizure notice received (proactive record check)',
  written_tvc_notice_30_plus_days: 'Written notice issued with >= 30 days & stated authority',
  written_notice_under_30_days_or_undated: 'Written notice < 30 days, undated, or missing alternative site details',
  verbal_warning_no_written_notice: 'Verbal removal warning without written notice or authority ID',
  seizure_without_inventory_memo: 'Goods/cart detained without signed inventory memo',
  seizure_with_signed_memo: 'Goods/cart detained with signed inventory memo (tracking release)',
});

export const JOURNEY_STATES = Object.freeze([
  'preparing_records',
  'checking_survey_roll',
  'verifying_vending_zone',
  'drafting_tvc_objection',
  'filing_grc_appeal',
  'awaiting_written_order',
  'closed_for_record',
]);

export const JOURNEY_STATE_LABELS = Object.freeze({
  preparing_records: '1. Preparing private records & checklist',
  checking_survey_roll: '2. Checking TVC survey roll & acknowledgement',
  verifying_vending_zone: '3. Verifying vending zone & competent authority',
  drafting_tvc_objection: '4. Drafting written TVC objection / correction note',
  filing_grc_appeal: '5. Seeking official GRC / Municipal Commissioner review',
  awaiting_written_order: '6. Awaiting written acknowledgement or order',
  closed_for_record: '7. Closed for personal record',
});

export const EVIDENCE_CHECKLIST_TAGS = Object.freeze([
  'survey_acknowledgement_or_slip',
  'certificate_of_vending_copy',
  'published_survey_roll_extract',
  'written_relocation_or_zone_notice',
  'seizure_inventory_memo',
  'municipal_fee_or_tehbazari_receipt',
  'vending_site_context_photo',
  'svanidhi_lor_kept_distinct',
]);

export const EVIDENCE_CHECKLIST_TAG_LABELS = Object.freeze({
  survey_acknowledgement_or_slip: 'TVC survey token / biometric acknowledgement slip',
  certificate_of_vending_copy: 'Existing / expired Certificate of Vending (CoV)',
  published_survey_roll_extract: 'Published draft/final survey roll page or screenshot',
  written_relocation_or_zone_notice: 'Dated relocation, eviction, or vending-zone notice',
  seizure_inventory_memo: 'Signed goods seizure memo or detention receipt',
  municipal_fee_or_tehbazari_receipt: 'Official municipal fee / challan / tehbazari receipt',
  vending_site_context_photo: 'Daylight stall & street-signage photo (EXIF-stripped)',
  svanidhi_lor_kept_distinct: 'PM SVANidhi LoR / loan slip (kept separate from CoV)',
});

export const DEFAULT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'confirm_ulb_tvc',
    label: 'Confirm the exact Municipal Corporation / Council and ward Town Vending Committee (TVC) covering the vending site.',
  },
  {
    id: 'locate_survey_or_cov',
    label: 'Keep your survey acknowledgement slip, published survey list serial number, or Certificate of Vending reference ready privately.',
  },
  {
    id: 'separate_svanidhi_from_cov',
    label: 'Keep PM SVANidhi micro-credit records (LoR/loan passbook) separate from statutory Certificate of Vending (CoV) proof.',
  },
  {
    id: 'check_notice_and_dates',
    label: 'Record notice number, issuing officer/TVC seal, publication date, objection window, and any stated alternative vending site.',
  },
  {
    id: 'verify_seizure_inventory',
    label: 'If goods were detained, note whether a signed inventory list was provided and check perishable vs non-perishable release timelines.',
  },
  {
    id: 'strip_metadata_and_pii',
    label: 'Strip photo EXIF/GPS metadata locally and redact Aadhaar, phone numbers, bank/UPI details, and signatures before sharing.',
  },
]);

export const SORT_OPTIONS = Object.freeze([
  'relevance',
  'authority_tier',
  'last_verified_desc',
  'id_asc',
]);

export const SORT_OPTION_LABELS = Object.freeze({
  relevance: 'Best match (query & jurisdiction relevance)',
  authority_tier: 'Authority level (Central → State → District → Municipal → TVC)',
  last_verified_desc: 'Most recently verified first',
  id_asc: 'Catalog ID (A–Z)',
});

export const SUBMISSION_KINDS = Object.freeze([
  'source_correction',
  'authority_mapping_dispute',
  'stale_or_broken_link',
  'zone_or_rule_dispute',
]);

export const SUBMISSION_KIND_LABELS = Object.freeze({
  source_correction: 'Report incorrect / outdated official source',
  authority_mapping_dispute: 'Dispute jurisdiction or competent authority mapping',
  stale_or_broken_link: 'Flag stale circular, missing date, or broken .gov.in link',
  zone_or_rule_dispute: 'Report state/local vending rule variation or boundary conflict',
});

export const CORRECTION_REASONS = Object.freeze([
  'broken_official_link',
  'outdated_notice_or_scheme',
  'wrong_jurisdiction_mapping',
  'missing_tvc_or_grc_channel',
  'conflicting_local_boundary',
  'inaccurate_plain_explanation',
]);

export const CORRECTION_REASON_LABELS = Object.freeze({
  broken_official_link: 'Official URL is broken or moved',
  outdated_notice_or_scheme: 'Source is superseded by a newer gazette/TVC notice',
  wrong_jurisdiction_mapping: 'Step mapped to the wrong authority or ULB tier',
  missing_tvc_or_grc_channel: 'Missing or unverified local TVC / GRC / RTI desk route',
  conflicting_local_boundary: 'Overlapping municipal / cantonment / railway boundary conflict',
  inaccurate_plain_explanation: 'Plain-language guidance misstates official scope',
});

export const DISPUTE_TARGETS = Object.freeze([
  'authority_mapping',
  'survey_record_guidance',
  'vending_zone_rule',
  'freshness_or_status',
  'plain_language_note',
]);

export const DISPUTE_TARGET_LABELS = Object.freeze({
  authority_mapping: 'Competent authority / jurisdiction mapping',
  survey_record_guidance: 'Survey roll / omission guidance',
  vending_zone_rule: 'Vending zone / relocation / seizure guidance',
  freshness_or_status: 'Record verification or stale status',
  plain_language_note: 'Plain-language explanation vs statutory text',
});

export const REVIEW_ACTIONS = Object.freeze([
  'approve',
  'reject',
  'revise',
  'retire',
  'reopen',
]);

export const REVIEW_ACTION_LABELS = Object.freeze({
  approve: 'Approve — verify source & mark current',
  reject: 'Reject — mark unverified / invalid proposal',
  revise: 'Revise — apply verified URL/requirement update & flag revision',
  retire: 'Retire — mark superseded / withdrawn',
  reopen: 'Reopen — restore for active verification',
});

export const CORRECTION_RESOLUTIONS = Object.freeze([
  'resolved',
  'dismissed',
  'escalated',
]);

export const CORRECTION_RESOLUTION_LABELS = Object.freeze({
  resolved: 'Resolved — catalog record updated or clarified',
  dismissed: 'Dismissed — verified current source remains accurate',
  escalated: 'Escalated — requires state/ULB official gazette check',
});

export const EVIDENCE_POLICY = Object.freeze({
  maxFileBytes: 5 * 1024 * 1024,
  maxImageDimensionPx: 4096,
  allowedExtensions: Object.freeze(['.jpg', '.jpeg', '.png', '.webp', '.pdf']),
  allowedMimeTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
});

export const FOLLOWUP_LIMITS = Object.freeze({
  maxNoteLength: 1000,
  maxLocationLength: 160,
  maxSummaryLength: 8000,
});

export const VENDOR_TERMINOLOGY_GLOSSARY = Object.freeze([
  {
    term: 'Certificate of Vending (CoV)',
    plain: 'Official street vending permit issued by the Town Vending Committee (TVC) for a fixed pitch, mobile cart, or weekly market.',
    statutoryBasis: 'Street Vendors Act, 2014 (Sections 4–6)',
  },
  {
    term: 'Town Vending Committee (TVC)',
    plain: 'Local city/ward committee with municipal officials and elected vendor representatives that runs surveys, demarcates zones, and issues certificates.',
    statutoryBasis: 'Street Vendors Act, 2014 (Section 22)',
  },
  {
    term: 'Section 3(3) Survey Safeguard',
    plain: 'Rule stating existing street vendors cannot be evicted or relocated until the TVC finishes the survey and issues Certificates of Vending.',
    statutoryBasis: 'Street Vendors Act, 2014 (Section 3(3))',
  },
  {
    term: 'Grievance Redressal Committee (GRC)',
    plain: 'Independent local dispute committee (headed by a civil judge or retired judicial officer under State rules) where vendors challenge TVC decisions or notices.',
    statutoryBasis: 'Street Vendors Act, 2014 (Section 20)',
  },
  {
    term: 'PM SVANidhi LoR vs CoV',
    plain: 'PM SVANidhi Letter of Recommendation (LoR) only helps you apply for a bank working-capital loan; it does NOT grant vending space rights like a CoV.',
    statutoryBasis: 'MoHUA PM SVANidhi Guidelines vs Street Vendors Act, 2014',
  },
  {
    term: 'Section 19 Seizure Inventory Memo',
    plain: 'A signed list of seized items given at the spot when goods are confiscated, needed to reclaim perishable or non-perishable items.',
    statutoryBasis: 'Street Vendors Act, 2014 (Section 19)',
  },
]);

export const USER_PERSONAS_AND_BOUNDARIES = Object.freeze({
  personas: Object.freeze([
    {
      role: 'guest_vendor',
      title: 'Street Vendor / Family / Union Helper (No Account Needed)',
      entryPoints: '/street-vendor-dispute-planner, /vendor-survey-dispute, /services/street-vendor-dispute-planner',
      capabilities: 'Plan survey/CoV/zone disputes, map 5-tier authorities, search sources, validate & EXIF-strip local evidence, save local drafts, export reviewed summary, submit zero-PII source corrections.',
    },
    {
      role: 'signed_in_vendor',
      title: 'Signed-in Citizen Account',
      entryPoints: 'Authenticated session on /street-vendor-dispute-planner',
      capabilities: 'Same capabilities with local browser drafts strictly isolated per signed-in user ID (`user:<id>` vs `guest`).',
    },
    {
      role: 'maintainer_reviewer',
      title: 'Civic Help Setu Maintainer (`admin` role in Clerk publicMetadata)',
      entryPoints: 'Maintainer Review Tab + /api/street-vendor-dispute-planner/{reviews,audit,review,correction-decision}',
      capabilities: 'Approve, reject, revise, retire, or reopen source records and resolve public correction/dispute tickets with mandatory audit reasons and server-enforced jurisdiction checks.',
    },
  ]),
  exclusions: Object.freeze([
    'Civic Help Setu does NOT file TVC objections, CoV renewals, RTI requests, or GRC appeals on your behalf.',
    'Civic Help Setu never decides survey eligibility, vending-zone legality, or whether an eviction or seizure is lawful.',
    'Never pay unofficial intermediaries or agents who promise guaranteed survey inclusion or stall allotment.',
    'Private photos and PDFs remain strictly inside your browser; zero raw files are uploaded or persisted on servers.',
  ]),
});

export const PRIVACY_AND_BOUNDARY_NOTICES = Object.freeze({
  nonSubmission:
    'Preparation & authority-routing planner only. Civic Help Setu does NOT submit applications, objections, or appeals to any TVC, Municipal Corporation, or GRC.',
  nonAdjudication:
    'Observations are neutral preparation checks only and never determine entitlement, certificate validity, or notice legality.',
  piiWarning:
    'Privacy guard: Do NOT enter your full name, Aadhaar, PAN, phone number, email, bank account, UPI ID, or passwords. Mask identity numbers before keeping copies.',
  evidenceRetention:
    'Privacy & retention rule: Evidence files stay strictly in browser memory for local validation and EXIF stripping; zero bytes are uploaded. Saved drafts store sanitized metadata only inside your device browser per user scope until you click Clear saved draft.',
  translationNotice:
    'Interface labels are translated where available. Official statutory wording, municipal rules, and source titles remain in authoritative English and are never silently altered.',
});

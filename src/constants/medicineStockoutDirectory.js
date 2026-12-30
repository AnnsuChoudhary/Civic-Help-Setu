/**
 * Versioned constants, enumerations, configurable freshness policy, and
 * clinical/administrative safety boundaries for the Public Hospital Essential
 * Medicine Stock-Out Reporting and Substitution Guidance Directory (#4302).
 *
 * Shared symmetrically by the React workspace and Vercel serverless API handler.
 * Node ESM safe (explicit `.js` extensions on all relative imports).
 */

export const MEDICINE_STOCKOUT_SCHEMA_VERSION = '1.0.0';
export const MEDICINE_STOCKOUT_DRAFT_SCHEMA_VERSION = 1;
export const MEDICINE_STOCKOUT_API_BASE = '/api/medicine-stockout-directory';
export const MEDICINE_STOCKOUT_STORAGE_KEY = 'chs_medicine_stockout_directory_v1';

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'institutional',
]);

export const AUTHORITY_LEVEL_LABELS = Object.freeze({
  central: 'Central government / MoHFW, NHM, CDSCO, DVDMS & vertical programmes',
  state: 'State / UT Medical Services Corporation & Health Department',
  district: 'District Health Administration (CMO / CDMO / District Drug Warehouse)',
  municipal: 'Municipal Corporation / ULB (urban dispensaries & corporation hospitals)',
  institutional: 'Public Hospital Pharmacy Store, PTC & Grievance Redressal Officer (GRO)',
});

export const RECORD_CATEGORIES = Object.freeze([
  'essential_medicine_policy',
  'supply_chain_procurement',
  'state_edl_programme',
  'vertical_disease_programme',
  'substitution_boundary_guidance',
  'jan_aushadhi_interface',
  'grievance_escalation_channel',
  'district_drug_warehouse',
  'municipal_dispensary_scope',
  'institutional_pharmacy_sop',
]);

export const RECORD_CATEGORY_LABELS = Object.freeze({
  essential_medicine_policy: 'Essential Medicine List (NLEM / State EDL) policy',
  supply_chain_procurement: 'Public procurement & DVDMS / e-Aushadhi supply chain',
  state_edl_programme: 'State / UT free essential drugs programme',
  vertical_disease_programme: 'Vertical programme counter (JSSK / NTEP / NACO / PM-JAY)',
  substitution_boundary_guidance: 'Hospital stock vs clinical substitution boundary',
  jan_aushadhi_interface: 'PMBJP Jan Aushadhi interface vs free hospital dispensary',
  grievance_escalation_channel: 'Official hospital, state, or central grievance channel',
  district_drug_warehouse: 'District CMO / Chief Medical Officer & drug warehouse',
  municipal_dispensary_scope: 'Municipal / ULB dispensary & corporation hospital scope',
  institutional_pharmacy_sop: 'Hospital pharmacy counter, NA stamp & local-purchase SOP',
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
  verified: 'Verified official reference',
  partial: 'Partial scope — verify facility tier or state applicability',
  conflicting: 'Conflicting / institution-specific rule — confirm at hospital desk',
  unverified: 'Unverified — awaiting maintainer verification',
  unsupported: 'Outside central/direct portal scope — route locally first',
  missing: 'Local directory unavailable — verify at district/hospital desk',
  retired: 'Retired record',
});

export const FRESHNESS_TIERS = Object.freeze([
  'counter_stock_notice',
  'procurement_supply_portal',
  'grievance_channel',
  'formulary_schedule',
  'statutory_policy',
]);

/**
 * Configurable maximum review age (in days) driven by volatility of each
 * healthcare supply-chain information type.
 */
export const FRESHNESS_MAX_AGE_DAYS = Object.freeze({
  counter_stock_notice: 14,
  procurement_supply_portal: 30,
  grievance_channel: 30,
  formulary_schedule: 90,
  statutory_policy: 180,
});

export const FRESHNESS_TIER_LABELS = Object.freeze({
  counter_stock_notice: 'Hospital counter & local-purchase notices (14-day review)',
  procurement_supply_portal: 'DVDMS / State MSC procurement portals (30-day review)',
  grievance_channel: 'Helplines & grievance escalation channels (30-day review)',
  formulary_schedule: 'State EDL & facility formulary schedules (90-day review)',
  statutory_policy: 'NLEM / NHM / CDSCO national policy frameworks (180-day review)',
});

export const FACILITY_TIERS = Object.freeze([
  'unknown',
  'shc_aam',
  'phc_uphc',
  'chc_sdh',
  'district_hospital',
  'state_medical_college',
  'central_autonomous_hospital',
  'municipal_corporation_hospital',
]);

export const FACILITY_TIER_LABELS = Object.freeze({
  unknown: 'Unsure — verify the facility tier and governing body on the OPD slip',
  shc_aam: 'Sub Health Centre / Ayushman Arogya Mandir (SHC-AAM)',
  phc_uphc: 'Primary Health Centre / Urban PHC (PHC / UPHC)',
  chc_sdh: 'Community Health Centre / Sub-District Hospital (CHC / SDH)',
  district_hospital: 'District Hospital (DH)',
  state_medical_college: 'State Government Medical College / Teaching Hospital',
  central_autonomous_hospital: 'Central Government / Autonomous Hospital (e.g., AIIMS / Central)',
  municipal_corporation_hospital: 'Municipal Corporation / ULB Dispensary or Hospital',
});

export const STOCKOUT_ISSUE_TYPES = Object.freeze([
  'not_selected',
  'formulary_counter_stockout',
  'offered_unprescribed_substitution',
  'directed_outside_purchase_without_na',
  'vertical_programme_counter_redirect',
  'outside_facility_tier_formulary',
  'supply_chain_or_batch_quarantine',
]);

export const STOCKOUT_ISSUE_LABELS = Object.freeze({
  not_selected: 'Select what happened at the pharmacy counter',
  formulary_counter_stockout: 'Prescribed essential medicine unavailable at counter (Stock-out)',
  offered_unprescribed_substitution: 'Asked to accept a different medicine, strength, or salt without doctor review',
  directed_outside_purchase_without_na: 'Told to buy outside (private / Jan Aushadhi) without dated NA stamp',
  vertical_programme_counter_redirect: 'Directed between general OPD counter and JSSK / NTEP / ART window',
  outside_facility_tier_formulary: 'Medicine may be outside this hospital tier formulary',
  supply_chain_or_batch_quarantine: 'Repeated warehouse indent delay or quarantined batch',
});

export const PROGRAMME_SCOPES = Object.freeze([
  'General OPD / IPD (NHM FDSI)',
  'Maternal & Sick Infant (JSSK)',
  'TB / DOTS Clinic (NTEP)',
  'ART / Link-ART Centre (NACO)',
  'AB-PMJAY Inpatient Package',
  'Unknown / Not checked',
]);

export const SUBSTITUTION_OBSERVATIONS = Object.freeze([
  'Not applicable / not offered',
  'Same generic salt, strength, and dosage form (brand variance only)',
  'Different strength or dosage form suggested (requires doctor review)',
  'Different active salt / therapeutic class suggested (clinical decision required)',
  'Asked to buy outside without clarity on generic parity',
]);

export const NA_ENDORSEMENT_OPTIONS = Object.freeze([
  'Not requested yet',
  'Dated NA (Not Available) stamp received on OPD slip',
  'NA stamp refused or counter gave verbal refusal only',
  'Hospital issued local-purchase / Jan Aushadhi slip',
  'Unknown',
]);

export const PROGRESS_STAGES = Object.freeze([
  'Documenting counter gap',
  'Checking EDL vs formulary vs prescriber boundary',
  'Requesting NA stamp & Medical Officer review',
  'Preparing evidence packet locally',
  'Ready for official procurement / grievance portal',
  'Tracking official acknowledgement locally',
]);

export const EVIDENCE_CHECKLIST_TAGS = Object.freeze([
  'Redacted OPD / token date note (no patient name/UHID)',
  'Generic salt, strength & dosage form verified',
  'Displayed EDL / formulary board status checked',
  'Dated NA / Out-of-stock endorsement status noted',
  'Prescribing doctor / MO review sought for any substitution',
  'Hospital GRO / CMO / State helpline reference recorded',
]);

export const DEFAULT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk-generic-spec-check',
    label: 'Confirm the prescribed generic salt (INN), strength, and dosage form (do not accept non-clinical drug changes)',
  },
  {
    id: 'chk-edl-vs-formulary',
    label: 'Check the displayed Essential Medicine List / Facility Formulary board to separate policy lists from hospital-tier scope',
  },
  {
    id: 'chk-programme-window',
    label: 'Verify whether the drug is issued at a dedicated counter (JSSK maternity/infant, NTEP TB/DOTS, NACO ART, or IPD ward)',
  },
  {
    id: 'chk-na-endorsement',
    label: 'Request a dated "Not Available (NA)" / Out-of-Stock endorsement on the OPD slip if an entitled formulary item is out of stock',
  },
  {
    id: 'chk-prescriber-return',
    label: 'Return to your prescribing doctor or Medical Officer before any substitution, dosage adjustment, or therapy switch',
  },
  {
    id: 'chk-privacy-redaction',
    label: 'Keep patient names, phone numbers, Aadhaar, ABHA IDs, UHID/MRN, faces, and clinical diagnoses out of local/public notes',
  },
]);

export const SORT_OPTIONS = Object.freeze([
  'relevance',
  'authority_tier',
  'last_verified_desc',
  'id_asc',
]);

export const SORT_OPTION_LABELS = Object.freeze({
  relevance: 'Relevance (exact ID, query hits, tier, verification, freshness)',
  authority_tier: 'Authority tier (Central -> State -> District -> Municipal -> Institutional)',
  last_verified_desc: 'Most recently verified first',
  id_asc: 'Record ID (A-Z)',
});

export const SUBMISSION_KINDS = Object.freeze([
  'source_correction',
  'classification_appeal',
]);

export const SUBMISSION_KIND_LABELS = Object.freeze({
  source_correction: 'Source record correction (broken URL, wrong portal, stale date)',
  classification_appeal: 'Automated classification or substitution-boundary appeal',
});

export const APPEAL_TARGETS = Object.freeze([
  'authority_mapping',
  'stockout_vs_tier_classification',
  'substitution_boundary_guidance',
  'freshness_or_verification_flag',
  'other',
]);

export const APPEAL_TARGET_LABELS = Object.freeze({
  authority_mapping: '5-tier authority mapping (Central / State / District / Municipal / Institutional)',
  stockout_vs_tier_classification: 'Formulary stock-out vs facility-tier exclusion classification',
  substitution_boundary_guidance: 'Clinical substitution boundary vs generic dispensing explanation',
  freshness_or_verification_flag: 'Source freshness or verification badge',
  other: 'Other classification or routing feedback',
});

export const CORRECTION_REASONS = Object.freeze([
  'broken_official_link',
  'outdated_edl_or_portal',
  'wrong_jurisdiction_mapping',
  'wrong_tier_or_stockout_classification',
  'substitution_boundary_clarification',
  'missing_state_programme_record',
  'other',
]);

export const CORRECTION_REASON_LABELS = Object.freeze({
  broken_official_link: 'Official government URL is broken or moved',
  outdated_edl_or_portal: 'Published EDL, procurement portal, or helpline changed',
  wrong_jurisdiction_mapping: 'Responsible authority tier is mapped incorrectly',
  wrong_tier_or_stockout_classification: 'Automated stock-out vs tier-scope classification looks wrong',
  substitution_boundary_clarification: 'Substitution-boundary wording needs clarification',
  missing_state_programme_record: 'Verified official .gov.in / .nic.in state record should be added',
  other: 'Other factual source discrepancy',
});

export const REVIEW_ACTIONS = Object.freeze([
  'approve',
  'correct',
  'needs_correction',
  'retire',
  'reopen',
]);

export const REVIEW_ACTION_LABELS = Object.freeze({
  approve: 'Approve & keep current',
  correct: 'Apply maintainer correction (URL / requirement / verified date)',
  needs_correction: 'Flag as needs correction',
  retire: 'Retire record from active verification',
  reopen: 'Reopen as unverified for re-audit',
});

export const CORRECTION_RESOLUTIONS = Object.freeze([
  'resolved',
  'dismissed',
  'escalated',
]);

export const CORRECTION_RESOLUTION_LABELS = Object.freeze({
  resolved: 'Resolved (verified & applied)',
  dismissed: 'Dismissed (outside scope / unsubstantiated)',
  escalated: 'Escalated for state/national health maintainer review',
});

export const EVIDENCE_POLICY = Object.freeze({
  maxFiles: 5,
  maxFileBytes: 5 * 1024 * 1024,
  maxImageDimensionPx: 4096,
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
});

export const FOLLOWUP_LIMITS = Object.freeze({
  maxNoteLength: 800,
  maxFacilityAliasLength: 100,
  maxSummaryLength: 8000,
});

export const USER_JOURNEY_STEPS = Object.freeze([
  {
    step: 1,
    title: 'Discovery & Boundaries',
    detail: 'Separate hospital stock-out reporting from clinical drug substitution decisions and identify the 5 authority tiers.',
  },
  {
    step: 2,
    title: 'Verify Official Sources',
    detail: 'Search multi-state EDL, DVDMS procurement, and grievance channels with freshness and unverified-state flags.',
  },
  {
    step: 3,
    title: 'Prepare Private Evidence',
    detail: 'Complete the NA-stamp checklist, strip image EXIF metadata locally, and avoid storing patient/clinical PII.',
  },
  {
    step: 4,
    title: 'Review & Escalate Officially',
    detail: 'Edit and confirm your redacted summary, then open the external official government portal to submit.',
  },
]);

export const MEDICINE_TERMINOLOGY_GLOSSARY = Object.freeze([
  {
    term: 'Essential Medicines List (NLEM / State EDL)',
    plainMeaning:
      'Government-notified list of priority medicines recommended or mandated for free supply across public health tiers. Being on an EDL does not prove live shelf stock at a specific counter.',
  },
  {
    term: 'Facility Formulary',
    plainMeaning:
      'The subset of medicines authorized for a specific hospital tier (for example, Sub-Centre vs PHC vs District Hospital vs Medical College).',
  },
  {
    term: 'Stock-Out & Dated "NA" Endorsement',
    plainMeaning:
      'When an entitled formulary medicine is out of stock on the pharmacy shelf; patients can ask for a dated "Not Available (NA)" stamp on the OPD slip for accountability or local-purchase rules.',
  },
  {
    term: 'Clinical Substitution vs Generic Name Parity',
    plainMeaning:
      'Switching to a different active ingredient, strength, dosage form, or therapy class is a clinical decision that ONLY a prescribing doctor / Medical Officer may make. Non-clinicians and digital directories must never advise drug substitutions.',
  },
  {
    term: 'DVDMS / e-Aushadhi & State MSCs',
    plainMeaning:
      'Public drug procurement and warehouse supply-chain systems (such as MoHFW DVDMS, TNMSC, RMSCL, OSMCL, KMSCL, UPMSCL, WBMSCL) that replenish public hospitals.',
  },
  {
    term: 'PMBJP Jan Aushadhi vs Free Hospital Dispensary',
    plainMeaning:
      'Jan Aushadhi Kendras sell affordable quality-tested generic medicines at notified prices; they are distinct from the free government hospital dispensary unless a hospital issues an authorized local-purchase / replacement slip.',
  },
]);

export const PRIVACY_AND_BOUNDARY_NOTICES = Object.freeze({
  nonClinicalBoundary:
    'Safety boundary: Civic Help Setu documents administrative medicine stock-outs and official channels only. It NEVER recommends drug substitutions (different salts, brands, strengths, or classes), dosage changes, or stopping treatment. Always return to your prescribing doctor or Medical Officer for any clinical decision.',
  noSubmissionGuarantee:
    'Civic Help Setu does NOT submit stock-out complaints, procurement indents, or clinical requests to any government portal and does NOT confirm live hospital pharmacy stock.',
  officialVsUserBoundary:
    'Official .gov.in / .nic.in procurement and grievance sources are separated from explanatory tips, unverified community observations, and maintainer notes.',
  piiMinimization:
    'Never enter patient names, phone numbers, Aadhaar, ABHA IDs, UHID/MRN numbers, addresses, medical diagnoses, passwords, OTPs, or payment details.',
  evidenceRetention:
    'Uploaded evidence is checked locally in your browser and never sent to Civic Help Setu servers. Raster image EXIF/GPS metadata is stripped before previewing; draft storage is opt-in per user/guest and stays in your browser only.',
});

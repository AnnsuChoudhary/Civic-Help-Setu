/**
 * Versioned constants, enumerations, freshness policies, and privacy notices
 * for the Municipal Parking Fee Dispute and Digital Receipt Verification Assistant (#4318).
 *
 * Shared between browser components and the serverless API handler (Node ESM safe).
 */

export const PARKING_SCHEMA_VERSION = '1.0.0';
export const PARKING_DRAFT_SCHEMA_VERSION = 1;
export const PARKING_API_BASE = '/api/parking-fee-dispute';
export const PARKING_DRAFT_STORAGE_PREFIX = 'civicbridge_parking_dispute_draft_v1';

export const AUTHORITY_LEVELS = Object.freeze([
  'central',
  'state',
  'district',
  'municipal',
  'institutional',
]);

export const AUTHORITY_LEVEL_LABELS = Object.freeze({
  central: 'Central government',
  state: 'State / UT government',
  district: 'District / Consumer forum',
  municipal: 'Municipal / local body',
  institutional: 'Operator / institutional',
});

export const RECORD_CATEGORIES = Object.freeze([
  'tariff_schedule',
  'regulatory_framework',
  'emergency_surge_rule',
  'commercial_parking_rule',
  'municipal_grievance',
  'consumer_redressal',
  'public_grievance_portal',
  'rti_records',
]);

export const RECORD_CATEGORY_LABELS = Object.freeze({
  tariff_schedule: 'Parking tariff schedule',
  regulatory_framework: 'Statutory parking rules',
  emergency_surge_rule: 'Air-quality / surge directive',
  commercial_parking_rule: 'Commercial complex rule',
  municipal_grievance: 'Municipal grievance channel',
  consumer_redressal: 'Consumer commission / helpline',
  public_grievance_portal: 'Public grievance portal',
  rti_records: 'RTI / tender record request',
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
  partial: 'Partial data — check portal',
  conflicting: 'Conflicting / transition notice',
  unverified: 'Unverified — needs review',
  unsupported: 'Not supported by this record',
  missing: 'Tariff data missing',
  retired: 'Retired record',
});

export const TARIFF_DATA_STATUSES = Object.freeze([
  'published_base_rates',
  'variable_by_lot',
  'conditional',
  'missing',
  'unsupported',
  'not_applicable',
]);

export const FRESHNESS_TIERS = Object.freeze([
  'dynamic_tariff',
  'municipal_circular',
  'grievance_portal',
  'statutory_rules',
]);

/**
 * Configurable maximum age (in days) before a source record is flagged stale
 * and blocked from appearing as a current verified fact.
 * Higher volatility information uses shorter verification intervals.
 */
export const FRESHNESS_MAX_AGE_DAYS = Object.freeze({
  dynamic_tariff: 30,
  municipal_circular: 90,
  grievance_portal: 90,
  statutory_rules: 180,
});

export const DISPUTE_ISSUE_TYPES = Object.freeze([
  'overcharge_above_posted',
  'no_receipt_or_invalid_receipt',
  'unposted_rate_board',
  'unauthorized_lot_or_attendant',
  'commercial_free_window_denied',
  'grap_surge_confusion',
  'vehicle_damage_or_service_deficiency',
  'request_tender_or_tariff_copy',
]);

export const DISPUTE_ISSUE_LABELS = Object.freeze({
  overcharge_above_posted: 'Charged above posted or published rate',
  no_receipt_or_invalid_receipt: 'No receipt or missing digital receipt details',
  unposted_rate_board: 'Missing or unreadable tariff display board',
  unauthorized_lot_or_attendant: 'Suspected unauthorized lot or attendant',
  commercial_free_window_denied: 'Commercial complex free window denied',
  grap_surge_confusion: 'Possible air-quality / surge fee confusion',
  vehicle_damage_or_service_deficiency: 'Service deficiency or damage at paid lot',
  request_tender_or_tariff_copy: 'Need certified tender or tariff schedule (RTI)',
});

export const VEHICLE_TYPES = Object.freeze([
  'two_wheeler',
  'four_wheeler',
  'commercial_vehicle',
  'electric_vehicle',
  'cycle',
  'other',
]);

export const VEHICLE_TYPE_LABELS = Object.freeze({
  two_wheeler: 'Two-wheeler',
  four_wheeler: 'Four-wheeler / Car',
  commercial_vehicle: 'Commercial vehicle',
  electric_vehicle: 'Electric vehicle (EV)',
  cycle: 'Bicycle',
  other: 'Other / unspecified',
});

export const RECEIPT_MODES = Object.freeze([
  'digital_qr_or_app',
  'printed_thermal',
  'handwritten_slip',
  'no_receipt',
]);

export const RECEIPT_MODE_LABELS = Object.freeze({
  digital_qr_or_app: 'Digital / QR / app receipt',
  printed_thermal: 'Printed machine slip',
  handwritten_slip: 'Handwritten slip',
  no_receipt: 'No receipt issued',
});

export const SORT_OPTIONS = Object.freeze([
  { value: 'relevance', label: 'Relevance (best match first)' },
  { value: 'authority_asc', label: 'Authority (A to Z)' },
  { value: 'verified_desc', label: 'Last verified (newest first)' },
  { value: 'id_asc', label: 'Record ID (A to Z)' },
]);

export const REVIEW_STATES = Object.freeze([
  'approved',
  'pending_review',
  'needs_correction',
  'retired',
]);

export const REVIEW_ACTIONS = Object.freeze({
  approve: 'approved',
  correct: 'needs_correction',
  retire: 'retired',
  reopen: 'approved',
});

export const CORRECTION_REASONS = Object.freeze([
  'outdated_tariff_rate',
  'broken_or_moved_url',
  'wrong_authority_mapping',
  'missing_circular_or_deadline',
  'conflicting_official_order',
  'language_or_clarity_issue',
  'other_record_error',
]);

export const CORRECTION_REASON_LABELS = Object.freeze({
  outdated_tariff_rate: 'Tariff rate appears outdated',
  broken_or_moved_url: 'Official link moved or broken',
  wrong_authority_mapping: 'Wrong authority or jurisdiction',
  missing_circular_or_deadline: 'Missing circular, rule, or deadline',
  conflicting_official_order: 'Conflicting official orders',
  language_or_clarity_issue: 'Plain-language or label issue',
  other_record_error: 'Other factual error',
});

export const EVIDENCE_POLICY = Object.freeze({
  maxBytes: 5 * 1024 * 1024, // 5 MB
  maxFiles: 6,
  maxImageDimensionPx: 4096,
  allowedMimeTypes: Object.freeze([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ]),
  allowedExtensions: Object.freeze(['.jpg', '.jpeg', '.png', '.webp', '.pdf']),
  retentionNotice:
    'Selected receipts and photos stay private in your browser memory or local draft storage. Nothing is uploaded to Civic Help Setu servers unless you choose an external official portal yourself. Do not keep files on a shared device; use Clear Draft when finished.',
  metadataNotice:
    'For JPEG, PNG, and WebP images, Civic Help Setu re-encodes the image locally on a canvas to strip EXIF, GPS, and camera metadata. Text printed inside the photo (timestamps, vehicle plates, QR codes, faces, UPI names) stays visible — crop or mask them before sharing. PDF metadata cannot be stripped safely inside the browser; inspect PDFs before sending to any authority.',
});

export const PRIVACY_AND_BOUNDARY_NOTICES = Object.freeze({
  noSubmission:
    'Civic Help Setu prepares checklists and draft summaries only. It does NOT submit any complaint, refund request, or RTI to a parking operator, municipality, consumer commission, or government portal.',
  neutralObservation:
    'A discrepancy flagged here is a reported observation based on the figures you entered and the referenced public source. It is not a legal ruling or a verified finding against any operator.',
  noCredentials:
    'Never enter passwords, OTPs, card numbers, CVVs, UPI PINs, bank account numbers, Aadhaar, PAN, phone numbers, or full residential addresses.',
  matchDisclaimer:
    'Matching a record explains why it appeared in search results. A match does not confirm eligibility, fee violation, or jurisdiction for your specific parking site.',
  translationNotice:
    'Only interface labels are translated. Official portal references, statutory rules, and procedural text stay in English and are not machine-translated.',
});
